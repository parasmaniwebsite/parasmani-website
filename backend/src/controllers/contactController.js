import { sendServerError } from "../utils/http.js";
import Contact from "../models/Contact.js";
import { scoreSpam } from "../utils/spam.js";
import { sendLeadAlert } from "../utils/sendEmail.js";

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
      isSpam: spam.isSpam,
      spamReason: spam.reason ?? undefined,
    });

    // The lead is already saved; the alert is best-effort. Awaited (not
    // fire-and-forget) because a serverless function can be frozen as soon as
    // it responds, which would drop the email.
    if (!contact.isSpam) {
      await sendLeadAlert(contact).catch((error) => {
        console.error("Lead alert failed:", error);
      });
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

// Dates from the admin's date pickers are Indian calendar days.
const istDay = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Older leads have no isSpam field at all, so "not spam" must be $ne: true.
const NOT_SPAM = { isSpam: { $ne: true } };

/**
 * GET /api/contact?page&limit&tab=spam&status&source&q&from&to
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

    const filter =
      query.tab === "spam"
        ? { ...base, isSpam: true }
        : {
            ...base,
            ...NOT_SPAM,
            ...(CONTACT_STATUSES.includes(query.status) ? { status: query.status } : {}),
          };

    const [contacts, total, statusCounts, spamCount] = await Promise.all([
      Contact.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Contact.countDocuments(filter),
      Contact.aggregate([
        { $match: { ...base, ...NOT_SPAM } },
        { $group: { _id: { $ifNull: ["$status", "New"] }, n: { $sum: 1 } } },
      ]),
      Contact.countDocuments({ ...base, isSpam: true }),
    ]);

    const counts = { all: 0, New: 0, Contacted: 0, Converted: 0, Closed: 0, spam: spamCount };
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

// Delete Contact
export const deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Contact deleted",
    });
  } catch (error) {
    sendServerError(res, error);
  }
};
