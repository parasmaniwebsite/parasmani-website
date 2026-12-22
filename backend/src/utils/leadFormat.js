/**
 * Builds the "new enquiry" alert email. Everything a visitor typed is
 * HTML-escaped before it goes into the email, so a message can't inject
 * links, images or markup into the team's inbox.
 */

const NAVY = "#18234D";
const COPPER = "#C68344";
const DEFAULT_COUNTRY_CODE = "91";

export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * wa.me link for a lead's phone. Strips spaces, dashes and trunk zeros, and
 * adds the country code unless the number already carries it.
 */
export const whatsappLink = (countryCode, phone) => {
  const digits = String(phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return null;

  const code = String(countryCode ?? "").replace(/\D/g, "") || DEFAULT_COUNTRY_CODE;
  const full = digits.startsWith(code) && digits.length > 10 ? digits : code + digits;
  return `https://wa.me/${full}`;
};

export const displayPhone = (countryCode, phone) => {
  const code = String(countryCode ?? "").replace(/\D/g, "");
  return code ? `+${code} ${phone ?? ""}`.trim() : String(phone ?? "");
};

const row = (label, value) =>
  value === undefined || value === null || value === ""
    ? ""
    : `<tr>
        <td style="padding:6px 12px 6px 0;color:#6B7280;font-size:13px;vertical-align:top;white-space:nowrap;">${label}</td>
        <td style="padding:6px 0;color:#111827;font-size:14px;">${value}</td>
      </tr>`;

export const buildLeadAlert = (contact) => {
  const name = contact.fullName || "Unknown";
  const phone = displayPhone(contact.countryCode, contact.contactNumber);
  const wa = whatsappLink(contact.countryCode, contact.contactNumber);
  const est = contact.estimate || null;
  const when = contact.createdAt
    ? new Date(contact.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    : "";

  const estimateRows = est
    ? [
        row("System", escapeHtml(est.systemLabel)),
        row("Product", escapeHtml(est.product)),
        row("Building", escapeHtml(est.buildingType)),
        row("City", escapeHtml(est.city)),
        row("Length", est.meters ? `${escapeHtml(est.meters)} m` : ""),
        row("Weight", escapeHtml(est.weight)),
      ].join("")
    : "";

  const html = `
  <div style="margin:0;padding:24px;background:#F4F5F7;font-family:Helvetica,Arial,sans-serif;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:12px;overflow:hidden;">
      <tr><td style="background:${NAVY};padding:20px 28px;">
        <p style="margin:0;color:#FFFFFF;font-size:17px;font-weight:bold;">New enquiry · ${escapeHtml(contact.source || "Enquiry Form")}</p>
      </td></tr>
      <tr><td style="padding:24px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0">
          ${row("Name", escapeHtml(name))}
          ${row("Phone", escapeHtml(phone))}
          ${row("Email", escapeHtml(contact.email))}
          ${row("Company", escapeHtml(contact.company))}
          ${row("Brand", escapeHtml(contact.brand))}
          ${row("Timeline", escapeHtml(contact.timeline))}
          ${estimateRows}
          ${row("Sent from page", escapeHtml(contact.page))}
          ${row("Came from", escapeHtml(contact.referrer))}
          ${row("Received", escapeHtml(when))}
        </table>
        <p style="margin:20px 0 6px;color:#6B7280;font-size:13px;">Message</p>
        <div style="padding:14px;background:#FBF5EF;border:1px solid ${COPPER};border-radius:8px;color:#111827;font-size:14px;line-height:21px;white-space:pre-wrap;">${escapeHtml(contact.message)}</div>
        ${
          wa
            ? `<p style="margin:24px 0 0;"><a href="${wa}" style="display:inline-block;padding:12px 20px;background:#25D366;color:#FFFFFF;border-radius:8px;font-weight:bold;font-size:14px;text-decoration:none;">Reply on WhatsApp</a></p>`
            : ""
        }
        <p style="margin:16px 0 0;color:#6B7280;font-size:12px;">Hitting Reply on this email writes to the customer${contact.email ? "" : " (no email given)"}.</p>
      </td></tr>
    </table>
  </div>`;

  const text = [
    `New enquiry (${contact.source || "Enquiry Form"})`,
    `Name: ${name}`,
    `Phone: ${phone}`,
    contact.email ? `Email: ${contact.email}` : "",
    contact.company ? `Company: ${contact.company}` : "",
    est ? `Estimate: ${[est.systemLabel, est.city, est.meters && `${est.meters} m`, est.weight].filter(Boolean).join(", ")}` : "",
    "",
    contact.message || "",
    "",
    wa ? `WhatsApp: ${wa}` : "",
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  return {
    subject: `New enquiry: ${name}${contact.company ? ` (${contact.company})` : ""}`,
    html,
    text,
  };
};
