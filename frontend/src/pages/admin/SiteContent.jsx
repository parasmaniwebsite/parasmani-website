import { useEffect, useRef, useState } from "react";
import { History, ImageUp, Lock, RotateCcw, Save, X } from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import api from "../../utils/serviceAPI";
import SITE_CONTENT_DEFAULTS from "../../content/siteContentDefaults.js";
import { mergeSiteContent } from "../../content/useSiteContent.js";

const SECTIONS = [
  { key: "packaging-sct", name: "Straight Tube – Packaging", page: "/straight-copper-tubes", imageField: "bigImage" },
  { key: "packaging-pancake", name: "Pancake Coil – Packaging", page: "/pancake-copper-coil", imageField: "bigImage" },
  { key: "packaging-fittings", name: "Fittings – Packaging", page: "/copper-fittings", imageField: "bigImage" },
  { key: "certificates", name: "Certificates", page: "/certifications", imageField: "imgUrl" },
];

const FIELDS = {
  packaging: [
    { name: "label", label: "Title", max: 60 },
    { name: "desc", label: "Description", max: 400, multiline: true },
  ],
  certificates: [
    { name: "type", label: "Small heading (e.g. ISO Certificate)", max: 60 },
    { name: "title", label: "Title", max: 60 },
  ],
};

/* Recommended upload size per section, shown next to every photo. */
const SIZE_HINT = {
  packaging: {
    size: "1920 × 770 px",
    detail: "Wide landscape photo (about 2.5 : 1). Keep the product in the centre: phones crop the left and right edges.",
  },
  certificates: {
    size: "1600 × 2263 px",
    detail: "Portrait A4 page: a clear scan or PDF export of the whole certificate, edges not cropped.",
  },
};

const FIELD_NAMES = {
  label: "Title",
  desc: "Description",
  type: "Small heading",
  title: "Title",
  issuer: "Sub-line",
  image: "Photo",
  isAvailable: "Shown",
};

// Vercel rejects requests over 4.5 MB; keep each save comfortably below it.
const MAX_SAVE_BYTES = 4 * 1024 * 1024;

/* Shrinks a photo in the browser before upload: at most 1920px wide, WebP
   (JPEG where WebP output is unsupported). Keeps uploads small and the site
   fast whatever the camera produced. */
const prepareImage = (file, quality) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1920 / img.naturalWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Could not read this image."));
          const webp = blob.type === "image/webp";
          const base = file.name.replace(/\.[^.]+$/, "") || "image";
          resolve({
            file: new File([blob], `${base}.${webp ? "webp" : "jpg"}`, { type: blob.type }),
            width: canvas.width,
            height: canvas.height,
          });
        },
        "image/webp",
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image. Use JPG, PNG or WebP."));
    };
    img.src = url;
  });

const formatDate = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const showValue = (field, value) => {
  if (value === null || value === undefined) return <span className="italic text-gray-400">original</span>;
  if (field === "image") {
    return <img src={value} alt="" className="h-12 w-16 rounded border border-gray-200 object-cover" />;
  }
  if (field === "isAvailable") return value ? "Shown" : "Coming Soon";
  return <span className="line-clamp-2 break-words">{String(value)}</span>;
};

/* What an item looks like with the admin's unsaved edits applied. */
const isItemDirty = (item, draft, fields, isCert) =>
  Boolean(draft) &&
  (Boolean(draft.file) ||
    fields.some((f) => draft.text?.[f.name] !== undefined && draft.text[f.name] !== (item[f.name] ?? "")) ||
    (isCert && draft.shown !== undefined && draft.shown !== Boolean(item.isAvailable)));

const ItemEditor = ({ section, index, item, draft, onChange, onError }) => {
  const isCert = section.key === "certificates";
  const fields = isCert ? FIELDS.certificates : FIELDS.packaging;
  const hint = isCert ? SIZE_HINT.certificates : SIZE_HINT.packaging;
  const defaults = SITE_CONTENT_DEFAULTS[section.key][index];
  const current = item[section.imageField];
  const text = (name) => draft?.text?.[name] ?? item[name] ?? "";
  const shown = draft?.shown ?? Boolean(item.isAvailable);
  const dirty = isItemDirty(item, draft, fields, isCert);

  const pickFile = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    try {
      const prepared = await prepareImage(picked, isCert ? 0.9 : 0.8);
      if (prepared.file.size > 3 * 1024 * 1024) throw new Error("Image is still too large after resizing.");
      onChange({
        file: prepared.file,
        preview: URL.createObjectURL(prepared.file),
        dims: `${prepared.width} × ${prepared.height} px`,
        ...(isCert ? { shown: true } : {}),
      });
    } catch (error) {
      onError(error.message);
    }
  };

  const image = draft?.preview || current;

  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-sm md:flex-row ${
        dirty ? "border-[#C67D55] ring-1 ring-[#C67D55]/30" : "border-gray-200"
      }`}
    >
      <div className="flex w-full flex-col gap-2 md:w-60 md:shrink-0">
        <div
          className={`flex items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 ${
            isCert ? "aspect-[3/4]" : "aspect-[5/2]"
          }`}
        >
          {image ? (
            <img src={image} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="px-3 text-center text-xs text-gray-400">No image (shows “Coming Soon”)</span>
          )}
        </div>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#18234D]/20 px-3 py-2 text-sm font-medium text-[#18234D] hover:bg-[#18234D]/5">
          <ImageUp size={16} />
          {draft?.file ? "Choose another" : "Replace photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickFile} />
        </label>
        <p className="rounded-lg bg-[#F7F4EF] px-3 py-2 text-xs leading-relaxed text-gray-600">
          <span className="font-semibold text-[#18234D]">Best size: {hint.size}</span>
          <br />
          {hint.detail} JPG, PNG or WebP; large photos are shrunk automatically.
        </p>
        {draft?.file && (
          <p className="text-center text-xs text-[#C67D55]">New photo ({draft.dims}), not saved yet</p>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {isCert ? `Card ${index + 1}` : `Step ${index + 1}`}
          {dirty && <span className="ml-2 normal-case tracking-normal text-[#C67D55]">• edited</span>}
        </p>

        {isCert && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={shown} onChange={(e) => onChange({ shown: e.target.checked })} />
            Show this certificate (unticked shows “Coming Soon”)
          </label>
        )}

        {fields.map((f) => {
          const value = text(f.name);
          const Input = f.multiline ? "textarea" : "input";
          return (
            <label key={f.name} className="flex flex-col gap-1 text-sm text-gray-700">
              <span className="flex justify-between">
                {f.label}
                <span className="text-xs text-gray-400">
                  {value.length}/{f.max}
                </span>
              </span>
              <Input
                value={value}
                maxLength={f.max}
                rows={f.multiline ? 3 : undefined}
                placeholder={defaults?.[f.name] ? `Original: ${defaults[f.name]}` : ""}
                onChange={(e) => onChange({ text: { ...draft?.text, [f.name]: e.target.value } })}
                className="rounded-lg border border-gray-200 px-3 py-2 text-[15px] focus:border-[#18234D] focus:outline-none"
              />
            </label>
          );
        })}
        <p className="text-xs text-gray-400">Clear a box and save to go back to the original text.</p>

        {dirty && (
          <button
            onClick={() => onChange(null)}
            className="w-fit rounded-lg px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100"
          >
            Discard changes to this {isCert ? "card" : "step"}
          </button>
        )}
      </div>
    </div>
  );
};

/* Asks for the admin's login password before a change goes live. */
const PasswordDialog = ({ title, summary, busy, error, onConfirm, onCancel }) => {
  const [password, setPassword] = useState("");
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus(), []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B1023]/60 p-4" role="dialog" aria-modal="true">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (password && !busy) onConfirm(password);
        }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#18234D]">
            <Lock size={18} /> {title}
          </h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>
        {summary && <p className="mb-4 text-sm text-gray-600">{summary}</p>}
        <label className="flex flex-col gap-1 text-sm text-gray-700">
          Your admin login password
          <input
            ref={inputRef}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-[15px] focus:border-[#18234D] focus:outline-none"
          />
        </label>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!password || busy}
            className="flex items-center gap-2 rounded-lg bg-[#18234D] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            <Save size={16} />
            {busy ? "Saving…" : "Confirm"}
          </button>
        </div>
      </form>
    </div>
  );
};

const errorMessage = (error) =>
  error.response?.data?.message || "Could not save. Check your connection and try again.";

const SiteContent = () => {
  const [sectionKey, setSectionKey] = useState(SECTIONS[0].key);
  const [overrides, setOverrides] = useState([]);
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [version, setVersion] = useState(0);
  const [drafts, setDrafts] = useState({});
  // { kind: "save" } or { kind: "undo", change }
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmError, setConfirmError] = useState("");

  const section = SECTIONS.find((s) => s.key === sectionKey);
  const isCert = sectionKey === "certificates";
  const fields = isCert ? FIELDS.certificates : FIELDS.packaging;
  const items = mergeSiteContent(SITE_CONTENT_DEFAULTS[sectionKey], overrides, section.imageField);
  const dirtyIndexes = items
    .map((item, index) => (isItemDirty(item, drafts[index], fields, isCert) ? index : -1))
    .filter((i) => i >= 0);
  const hasUnsaved = dirtyIndexes.length > 0;

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(`/api/content/${sectionKey}`, { params: { t: Date.now() } }),
      api.get(`/api/content/${sectionKey}/history`),
    ])
      .then(([content, history]) => {
        if (!active) return;
        setOverrides(content.data.items || []);
        setChanges(history.data.changes || []);
        setError("");
      })
      .catch(() => active && setError("Could not load this section. Check your connection and refresh."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [sectionKey, version]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!hasUnsaved) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  const updateDraft = (index, patch) => {
    setNotice(null);
    setDrafts((all) => {
      if (patch === null) {
        const next = { ...all };
        delete next[index];
        return next;
      }
      return { ...all, [index]: { ...all[index], ...patch } };
    });
  };

  const switchSection = (key) => {
    if (key === sectionKey) return;
    if (hasUnsaved && !window.confirm("You have unsaved changes in this section. Discard them?")) return;
    setDrafts({});
    setNotice(null);
    setLoading(true);
    setOverrides([]);
    setChanges([]);
    setSectionKey(key);
  };

  const openSave = () => {
    const missingImage = dirtyIndexes.find((i) => {
      const shown = drafts[i]?.shown ?? Boolean(items[i].isAvailable);
      return isCert && shown && !items[i].imgUrl && !drafts[i]?.file;
    });
    if (missingImage !== undefined) {
      setNotice({ type: "error", text: `Card ${missingImage + 1}: add a certificate image before showing it.` });
      return;
    }
    const bytes = dirtyIndexes.reduce((n, i) => n + (drafts[i]?.file?.size || 0), 0);
    if (bytes > MAX_SAVE_BYTES) {
      setNotice({ type: "error", text: "Too many large photos for one save. Save a few, then the rest." });
      return;
    }
    setConfirmError("");
    setConfirm({ kind: "save" });
  };

  const runConfirmed = async (password) => {
    setBusy(true);
    setConfirmError("");
    try {
      if (confirm.kind === "save") {
        const form = new FormData();
        form.append("password", password);
        const payload = dirtyIndexes.map((index) => {
          const draft = drafts[index];
          const fieldsOut = {};
          for (const f of fields) {
            const value = draft.text?.[f.name];
            if (value !== undefined && value !== (items[index][f.name] ?? "")) fieldsOut[f.name] = value;
          }
          if (isCert && draft.shown !== undefined && draft.shown !== Boolean(items[index].isAvailable)) {
            fieldsOut.isAvailable = draft.shown;
          }
          return { index, fields: fieldsOut };
        });
        form.append("items", JSON.stringify(payload));
        for (const index of dirtyIndexes) {
          if (drafts[index].file) form.append(`image-${index}`, drafts[index].file);
        }
        await api.put(`/api/content/${sectionKey}`, form);
        setDrafts({});
        setNotice({ type: "ok", text: "Saved. Live on the site within a minute." });
      } else {
        await api.post(`/api/content/history/${confirm.change._id}/restore`, { password });
        setNotice({ type: "ok", text: "Undone. Live on the site within a minute." });
      }
      setConfirm(null);
      setVersion((v) => v + 1);
    } catch (err) {
      setConfirmError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const describeUndo = (change) =>
    `Put back the earlier ${(FIELD_NAMES[change.field] || change.field).toLowerCase()} of ${
      isCert ? "card" : "step"
    } ${change.index + 1}.`;

  return (
    <AdminLayout>
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div>
          <h1 className="h2 text-[#18234D]">Site Content</h1>
          <p className="mt-1 text-sm text-gray-500">
            Change packaging photos and text, and the certificate cards. Edit as many as you like, then press{" "}
            <b>Save all changes</b> and confirm with your login password. Every change is recorded below and can be
            undone.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => switchSection(s.key)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                s.key === sectionKey ? "bg-[#18234D] text-white" : "bg-white text-[#18234D] ring-1 ring-gray-200 hover:bg-gray-50"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <a href={section.page} target="_blank" rel="noreferrer" className="text-sm text-[#C67D55] underline">
            Open this page on the site ↗
          </a>
          <p className="text-sm text-gray-500">
            Photo size for this section:{" "}
            <b className="text-[#18234D]">{(isCert ? SIZE_HINT.certificates : SIZE_HINT.packaging).size}</b>
          </p>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && (
          <p
            className={`rounded-lg px-4 py-3 text-sm ${
              notice.type === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
            }`}
          >
            {notice.text}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : (
          <div className="flex flex-col gap-4">
            {items.map((item, index) => (
              <ItemEditor
                key={`${sectionKey}-${index}`}
                section={section}
                index={index}
                item={item}
                draft={drafts[index]}
                onChange={(patch) => updateDraft(index, patch)}
                onError={(text) => setNotice({ type: "error", text })}
              />
            ))}
          </div>
        )}

        {hasUnsaved && (
          <div className="sticky bottom-3 z-30 rounded-2xl border border-[#C67D55]/40 bg-white/95 px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-700">
                <b>{dirtyIndexes.length}</b> {isCert ? "card" : "step"}
                {dirtyIndexes.length > 1 ? "s" : ""} changed, not saved yet
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setDrafts({});
                    setNotice(null);
                  }}
                  className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
                >
                  Discard all
                </button>
                <button
                  onClick={openSave}
                  className="flex items-center gap-2 rounded-lg bg-[#18234D] px-4 py-2 text-sm font-medium text-white"
                >
                  <Save size={16} /> Save all changes
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[#18234D]">
            <History size={18} /> Change history
          </h2>
          {changes.length === 0 ? (
            <p className="text-sm text-gray-500">No changes yet. The site shows the original content.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {changes.map((change) => (
                <li key={change._id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center">
                  <div className="w-44 shrink-0 text-gray-500">
                    <div>{formatDate(change.createdAt)}</div>
                    <div className="truncate text-xs text-gray-400">{change.adminEmail}</div>
                  </div>
                  <div className="w-40 shrink-0 font-medium text-gray-700">
                    {isCert ? "Card" : "Step"} {change.index + 1} · {FIELD_NAMES[change.field] || change.field}
                  </div>
                  <div className="flex min-w-0 flex-1 items-center gap-2 text-gray-600">
                    <div className="min-w-0 max-w-[45%]">{showValue(change.field, change.before)}</div>
                    <span className="text-gray-400">→</span>
                    <div className="min-w-0 max-w-[45%]">{showValue(change.field, change.after)}</div>
                  </div>
                  <button
                    onClick={() => {
                      setConfirmError("");
                      setConfirm({ kind: "undo", change });
                    }}
                    title="Put back the value before this change"
                    className="flex w-fit items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-[#18234D] ring-1 ring-gray-200 hover:bg-gray-50"
                  >
                    <RotateCcw size={14} /> Undo
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {confirm && (
        <PasswordDialog
          title={confirm.kind === "save" ? "Confirm and publish" : "Confirm undo"}
          summary={
            confirm.kind === "save"
              ? `${dirtyIndexes.length} ${isCert ? "card" : "step"}${dirtyIndexes.length > 1 ? "s" : ""} will change on the live site.`
              : describeUndo(confirm.change)
          }
          busy={busy}
          error={confirmError}
          onConfirm={runConfirmed}
          onCancel={() => !busy && setConfirm(null)}
        />
      )}
    </AdminLayout>
  );
};

export default SiteContent;
