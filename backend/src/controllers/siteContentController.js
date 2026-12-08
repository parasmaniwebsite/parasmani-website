import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../models/admin.js";
import SiteContent from "../models/SiteContent.js";
import ContentChange from "../models/ContentChange.js";
import { uploadContentImage } from "../utils/contentUpload.js";
import { sendServerError } from "../utils/http.js";

const SHORT = 60;
const LONG = 400;

/* The only sections and fields the admin can change. Item counts match the
   site's built-in lists; a section never grows or shrinks from here. */
export const SECTIONS = {
  "packaging-sct": { count: 4, text: { label: SHORT, desc: LONG } },
  "packaging-pancake": { count: 4, text: { label: SHORT, desc: LONG } },
  "packaging-fittings": { count: 3, text: { label: SHORT, desc: LONG } },
  certificates: {
    count: 6,
    text: { type: SHORT, title: SHORT, issuer: SHORT },
    boolean: ["isAvailable"],
  },
};

const badRequest = (res, message) => res.status(400).json({ success: false, message });

/* Writes field changes for one item and logs each one. A value of null
   removes the override, so the site falls back to its built-in default. */
const applyChanges = async (key, index, changes, adminEmail) => {
  const doc = (await SiteContent.findOne({ key })) || new SiteContent({ key, items: [] });
  let item = doc.items.find((i) => i.index === index);
  if (!item) {
    doc.items.push({ index, fields: {} });
    item = doc.items[doc.items.length - 1];
  }

  const fields = { ...(item.fields || {}) };
  const log = [];
  for (const [field, value] of Object.entries(changes)) {
    const before = field in fields ? fields[field] : null;
    if (before === value) continue;
    if (value === null) delete fields[field];
    else fields[field] = value;
    log.push({ key, index, field, before, after: value, adminEmail });
  }

  item.fields = fields;
  doc.items = doc.items.filter((i) => Object.keys(i.fields || {}).length > 0);
  doc.markModified("items");
  await doc.save();
  // Sequential inserts keep field order in the history for one save.
  for (const entry of log) await ContentChange.create(entry);
  return log.length;
};

export const getContent = async (req, res) => {
  try {
    const { key } = req.params;
    if (!SECTIONS[key]) return res.status(404).json({ success: false, message: "Not found." });
    const doc = await SiteContent.findOne({ key }).lean();
    const items = (doc?.items || [])
      .filter((i) => Object.keys(i.fields || {}).length > 0)
      .sort((a, b) => a.index - b.index);
    res.set("Cache-Control", "public, max-age=60");
    return res.json({ key, items });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/* Turns one item's submitted fields into changes, or returns an error
   message. Empty text means "use the built-in default again". */
const parseFields = (section, fields) => {
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return { error: "Invalid fields." };
  const changes = {};
  for (const [field, raw] of Object.entries(fields)) {
    if (field in section.text) {
      if (typeof raw !== "string") return { error: `Invalid ${field}.` };
      const value = raw.trim();
      if (value.length > section.text[field]) {
        return { error: `${field} must be at most ${section.text[field]} characters.` };
      }
      changes[field] = value || null;
    } else if (section.boolean?.includes(field)) {
      if (raw !== true && raw !== false && raw !== "true" && raw !== "false") return { error: `Invalid ${field}.` };
      changes[field] = raw === true || raw === "true";
    } else {
      return { error: `Unknown field: ${field}.` };
    }
  }
  return { changes };
};

/* Changes to live content need the admin's login password again, so a
   stolen session token alone cannot replace what visitors see. */
const passwordConfirmed = async (req) => {
  const password = req.body?.password;
  if (typeof password !== "string" || !password || password.length > 200) return false;
  const admin = await Admin.findById(req.adminId).select("password");
  return Boolean(admin) && bcrypt.compare(password, admin.password);
};

const wrongPassword = (res) =>
  res.status(403).json({ success: false, message: "Password is incorrect. Changes were not saved." });

const IMAGE_FIELD = /^image-(\d+)$/;

/* Saves every edited item of one section in one go: validates everything,
   checks the password, uploads the images, then writes. Nothing is written
   if any step fails. */
export const saveContentBatch = async (req, res) => {
  try {
    const { key } = req.params;
    const section = SECTIONS[key];
    if (!section) return res.status(404).json({ success: false, message: "Not found." });

    let items;
    try {
      items = JSON.parse(req.body?.items ?? "");
    } catch {
      return badRequest(res, "Invalid request.");
    }
    if (!Array.isArray(items)) return badRequest(res, "Invalid request.");

    const plan = new Map(); // index -> changes
    for (const item of items) {
      const index = item?.index;
      if (!Number.isInteger(index) || index < 0 || index >= section.count || plan.has(index)) {
        return badRequest(res, "Unknown item.");
      }
      const { changes, error } = parseFields(section, item.fields ?? {});
      if (error) return badRequest(res, error);
      plan.set(index, changes);
    }

    const files = new Map();
    for (const file of req.files || []) {
      const match = IMAGE_FIELD.exec(file.fieldname);
      const index = match ? Number(match[1]) : NaN;
      if (!plan.has(index) || files.has(index)) return badRequest(res, "Unexpected image.");
      files.set(index, file);
    }

    const total = [...plan.values()].reduce((n, c) => n + Object.keys(c).length, 0) + files.size;
    if (total === 0) return badRequest(res, "Nothing to change.");

    if (!(await passwordConfirmed(req))) return wrongPassword(res);

    try {
      for (const [index, file] of files) plan.get(index).image = await uploadContentImage(file);
    } catch (error) {
      console.error("[site-content] image upload failed:", error);
      return res.status(502).json({ success: false, message: "Image upload failed. Nothing was saved. Please try again." });
    }

    let changed = 0;
    for (const [index, changes] of plan) {
      if (Object.keys(changes).length) changed += await applyChanges(key, index, changes, req.admin?.email);
    }
    return res.json({ success: true, changed });
  } catch (error) {
    return sendServerError(res, error);
  }
};

export const getContentHistory = async (req, res) => {
  try {
    const { key } = req.params;
    if (!SECTIONS[key]) return res.status(404).json({ success: false, message: "Not found." });
    const changes = await ContentChange.find({ key }).sort({ _id: -1 }).limit(200).lean();
    return res.json({ changes });
  } catch (error) {
    return sendServerError(res, error);
  }
};

export const restoreContentChange = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badRequest(res, "Invalid request.");
    const change = await ContentChange.findById(req.params.id).lean();
    if (!change || !SECTIONS[change.key]) {
      return res.status(404).json({ success: false, message: "Change not found." });
    }
    if (!(await passwordConfirmed(req))) return wrongPassword(res);
    await applyChanges(change.key, change.index, { [change.field]: change.before ?? null }, req.admin?.email);
    return res.json({ success: true });
  } catch (error) {
    return sendServerError(res, error);
  }
};
