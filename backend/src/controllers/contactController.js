import { sendServerError } from "../utils/http.js";
import Contact from "../models/Contact.js";
import { scoreSpam } from "../utils/spam.js";
import { sendLeadAlert } from "../utils/sendEmail.js";
import { sendLeadPush } from "../utils/push.js";
import { istDay, endOfTodayIst } from "../utils/ist.js";

// Create Contact
const MAX_LENGTH = {
  fullName: 120,
  contactNumber: 30,
  email: 200,
  message: 5000,
  company: 200,
  brand: 120,
  timeline: 120,
  countryCode: 6,
  page: 300,
  referrer: 300,
};

// Hidden field on the public forms. People never see it; bots fill it in.
export const HONEYPOT_FIELD = "website";

export const createContact = async (req, res) => {
  try {
    const body = req.body ?? {};

    // Bots fill the hidden field. They get the normal reply and the lead is
    // kept in Spam (never alerted), in case a browser autofill ever filled it
    // for a real visitor.
    const honeypotHit =
      typeof body[HONEYPOT_FIELD] === "string" && body[HONEYPOT_FIELD].trim() !== "";

    for (const [field, max] of Object.entries(MAX_LENGTH)) {
      const value = body[field];
      if (value === undefined || value === null) continue;
      if (typeof value !== "string" || value.length > max) {
        return res.status(400).json({
          success: false,
          message: "Please check the details and try again.",
        });
      }
    }

    const {
      fullName,
      contactNumber,
      email,
      message,
      source,
      company,
      brand,
      timeline,
      estimate,
      page,
      referrer,
    } = body;

    const countryCode =
      typeof body.countryCode === "string"
        ? body.countryCode.replace(/[^0-9]/g, "") || undefined
        : undefined;

    const spam = honeypotHit
      ? { isSpam: true, reason: "Filled the hidden field (likely a bot)" }
      : scoreSpam({ fullName, email, message, company });

    /* Everything after `message` is optional and only the project estimator
       sends it. Left undefined, `source` falls back to its schema default and
       the rest are simply absent. */
    const contact = await Contact.create({
      fullName,
      countryCode,
      contactNumber,
      email,
      message,
      source,
      company,
      brand,
      timeline,
      estimate,
      page,
      referrer,
      isSpam: spam.isSpam,
      spamReason: spam.reason ?? undefined,
    });

    // The lead is already saved; the alert is best-effort. Awaited (not
    // fire-and-forget) because a serverless function can be frozen as soon as
    // it responds, which would drop the email.
    if (!contact.isSpam) {
      await Promise.all([
        sendLeadAlert(contact).catch((error) => {
          console.error("Lead alert failed:", error);
        }),
        sendLeadPush(contact),
      ]);
    }

    res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

// Get Contacts
const DEFAULT_PAGE_SIZE = 50;
// High enough for the CSV export to fetch every matching lead in one call.
const MAX_PAGE_SIZE = 5000;
const SEARCH_FIELDS = ["fullName", "contactNumber", "email", "company", "message"];
const SOURCES = ["Enquiry Form", "Project Estimator"];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// Older leads have no isSpam field at all, so "not spam" must be $ne: true.
const NOT_SPAM = { isSpam: { $ne: true } };

/**
 * GET /api/contact?page&limit&tab=spam|due|trash&status&source&q&from&to
 * Everything except paging is a filter; `counts` ignores status (so every tab
 * badge stays visible) but respects search, source and dates.
 */
export const getContacts = async (req, res) => {
  try {
    const query = req.query ?? {};
    const limit = Math.min(toInt(query.limit, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
    const page = toInt(query.page, 1);

    const base = {};

    if (typeof query.q === "string" && query.q.trim()) {
      const pattern = new RegExp(escapeRegex(query.q.trim().slice(0, 100)), "i");
      base.$or = SEARCH_FIELDS.map((field) => ({ [field]: pattern }));
    }

    if (SOURCES.includes(query.source)) {
      base.source = query.source === "Enquiry Form"
        ? { $in: ["Enquiry Form", null] }
        : query.source;
    }

    const from = istDay(query.from);
    const to = istDay(query.to);
    if (from || to) {
      base.createdAt = {};
      if (from) base.createdAt.$gte = from;
      if (to) base.createdAt.$lt = new Date(to.getTime() + 24 * 60 * 60 * 1000);
    }

    // Leads in Trash are counted and listed only in the Trash tab. `null` also
    // matches older leads, which have no deletedAt at all.
    const live = { ...base, deletedAt: null };
    const trash = { ...base, deletedAt: { $ne: null } };
    const due = {
      ...live,
      ...NOT_SPAM,
      status: { $ne: "Closed" },
      followUpAt: { $ne: null, $lt: endOfTodayIst() },
    };

    const filter =
      query.tab === "spam"
        ? { ...live, isSpam: true }
        : query.tab === "trash"
        ? trash
        : query.tab === "due"
        ? due
        : {
            ...live,
            ...NOT_SPAM,
            ...(CONTACT_STATUSES.includes(query.status) ? { status: query.status } : {}),
          };

    const [contacts, total, statusCounts, spamCount, dueCount, trashCount] = await Promise.all([
      Contact.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Contact.countDocuments(filter),
      Contact.aggregate([
        { $match: { ...live, ...NOT_SPAM } },
        { $group: { _id: { $ifNull: ["$status", "New"] }, n: { $sum: 1 } } },
      ]),
      Contact.countDocuments({ ...live, isSpam: true }),
      Contact.countDocuments(due),
      Contact.countDocuments(trash),
    ]);

    const counts = { all: 0, New: 0, Contacted: 0, Converted: 0, Closed: 0, spam: spamCount, due: dueCount, trash: trashCount };
    for (const { _id, n } of statusCounts) {
      counts.all += n;
      if (_id in counts) counts[_id] += n;
    }

    res.status(200).json({
      success: true,
      contacts,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
      counts,
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

// Mark / unmark spam
export const setContactSpam = async (req, res) => {
  try {
    const { isSpam } = req.body ?? {};

    if (typeof isSpam !== "boolean") {
      return res.status(400).json({ success: false, message: "isSpam must be true or false." });
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      isSpam
        ? { isSpam: true, spamReason: "Marked as spam by admin" }
        : { isSpam: false, $unset: { spamReason: 1 } },
      { new: true, runValidators: true },
    );

    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }

    res.status(200).json({ success: true, contact });
  } catch (error) {
    sendServerError(res, error);
  }
};

// Update Status
export const CONTACT_STATUSES = ["New", "Contacted", "Converted", "Closed"];

export const updateContactStatus = async (req, res) => {
  try {
    const { status } = req.body ?? {};

    if (!CONTACT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${CONTACT_STATUSES.join(", ")}.`,
      });
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true },
    );

    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }

    res.status(200).json({
      success: true,
      contact,
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

// One lead, for opening an enquiry straight from a phone alert
export const getContact = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id).lean();
    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }
    res.status(200).json({ success: true, contact });
  } catch (error) {
    sendServerError(res, error);
  }
};

const MAX_NOTE = 2000;

export const addContactNote = async (req, res) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text || text.length > MAX_NOTE) {
      return res.status(400).json({ success: false, message: `Write a note of up to ${MAX_NOTE} characters.` });
    }
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { $push: { notes: { text, by: req.admin.email, at: new Date() } } },
      { new: true, runValidators: true },
    );
    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }
    res.status(201).json({ success: true, contact });
  } catch (error) {
    sendServerError(res, error);
  }
};

// Body: { date: "2026-12-25" } to set, { date: null } to clear
export const setContactFollowUp = async (req, res) => {
  try {
    const { date } = req.body ?? {};
    const followUpAt = date === null ? null : istDay(date);
    if (date !== null && !followUpAt) {
      return res.status(400).json({ success: false, message: "Pick a valid date." });
    }
    const contact = await Contact.findByIdAndUpdate(req.params.id, { followUpAt }, { new: true });
    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }
    res.status(200).json({ success: true, contact });
  } catch (error) {
    sendServerError(res, error);
  }
};

const setTrashed = (deletedAt, message) => async (req, res) => {
  try {
    const contact = await Contact.findByIdAndUpdate(req.params.id, { deletedAt: deletedAt() }, { new: true });
    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }
    res.status(200).json({ success: true, message });
  } catch (error) {
    sendServerError(res, error);
  }
};

// Delete moves a lead to Trash; nothing is erased.
export const deleteContact = setTrashed(() => new Date(), "Moved to Trash");
export const restoreContact = setTrashed(() => null, "Restored");
