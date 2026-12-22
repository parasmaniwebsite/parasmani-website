import { useState } from "react";
import { CalendarClock, StickyNote } from "lucide-react";
import api from "../../utils/serviceAPI";

// Follow-up dates are Indian calendar days, whatever the phone's own time zone.
const istDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "";

const stamp = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
  });

const heading = "flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#6D7487]";
// 16px on phones: iPhone zooms the page into any smaller text box.
const field = "rounded-lg border border-[#E2E5EC] bg-white px-3 text-[16px] text-[#141C3A] focus:border-slate-400 focus:outline-none sm:text-[14px]";

/** Follow-up date and team notes inside one enquiry. */
const LeadFollowUp = ({ contact, onUpdated }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (request) => {
    try {
      setBusy(true);
      setError("");
      const res = await request();
      onUpdated(res.data.contact);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Could not save. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const setDate = (date) => save(() => api.patch(`/api/contact/${contact._id}/follow-up`, { date: date || null }));

  const addNote = async (event) => {
    event.preventDefault();
    if (await save(() => api.post(`/api/contact/${contact._id}/notes`, { text: note }))) setNote("");
  };

  const current = istDate(contact.followUpAt);

  return (
    <div className="mt-4 rounded-xl border border-[#ECECEC] bg-[#FAFAFB] p-4">
      <label htmlFor="follow-up-date" className={heading}>
        <CalendarClock size={14} /> Follow up on
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          id="follow-up-date"
          type="date"
          value={current}
          disabled={busy}
          onChange={(e) => setDate(e.target.value)}
          className={`${field} h-[42px]`}
        />
        {current && (
          <button type="button" disabled={busy} onClick={() => setDate(null)} className="h-[42px] px-2 text-[14px] font-medium text-[#A35A2D] hover:underline">
            Clear
          </button>
        )}
      </div>

      <form onSubmit={addNote} className="mt-5">
        <label htmlFor="lead-note" className={heading}>
          <StickyNote size={14} /> Notes
        </label>
        <div className="mt-2 flex items-start gap-2">
          <textarea
            id="lead-note"
            rows={2}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={`${field} min-w-0 flex-1 resize-y py-2.5`}
          />
          <button type="submit" disabled={busy || !note.trim()} className="h-[42px] shrink-0 rounded-lg bg-[#141C3A] px-4 text-[14px] font-semibold text-white disabled:opacity-40">
            Add
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mt-2 text-[14px] font-medium text-red-700">{error}</p>}

      {contact.notes?.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3">
          {[...contact.notes].reverse().map((item) => (
            <li key={item._id} className="rounded-lg border border-[#ECECEC] bg-white p-3">
              <p className="whitespace-pre-wrap break-words text-[14px] leading-[21px] text-[#141C3A]">{item.text}</p>
              <p className="mt-1 text-[12px] text-[#6D7487]">{stamp(item.at)}{item.by ? ` · ${item.by}` : ""}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LeadFollowUp;
