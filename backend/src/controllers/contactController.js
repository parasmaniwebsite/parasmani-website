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
  countryCode: 4,
};

// Hidden field on the public forms. People never see it; bots fill it in.
export const HONEYPOT_FIELD = "website";

export const createContact = async (req, res) => {
  try {
    const body = req.body ?? {};

    // Bots get the normal success reply so they learn nothing, but nothing is
    // saved.
    if (typeof body[HONEYPOT_FIELD] === "string" && body[HONEYPOT_FIELD].trim()) {
      return res.status(201).json({
        success: true,
        message: "Enquiry submitted successfully",
      });
    }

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

    const spam = scoreSpam({ fullName, email, message, company });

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
export const getContacts = async (req, res) => {
  try {
    const contacts = await Contact.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      contacts,
    });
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
