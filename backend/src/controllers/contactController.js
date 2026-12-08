import { sendServerError } from "../utils/http.js";
import Contact from "../models/Contact.js";

// Create Contact
export const createContact = async (req, res) => {
  try {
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
    } = req.body;

    /* Everything after `message` is optional and only the project estimator
       sends it. Left undefined, `source` falls back to its schema default and
       the rest are simply absent. */
    const contact = await Contact.create({
      fullName,
      contactNumber,
      email,
      message,
      source,
      company,
      brand,
      timeline,
      estimate,
    });

    res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
      contact,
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
