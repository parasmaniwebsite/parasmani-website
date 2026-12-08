import { useCallback, useEffect, useState } from "react";
import { History, ImageUp, RotateCcw, Save } from "lucide-react";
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

const FIELD_NAMES = {
  label: "Title",
  desc: "Description",
  type: "Small heading",
  title: "Title",
  issuer: "Sub-line",
  image: "Photo",
  isAvailable: "Shown",
};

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
          resolve(new File([blob], `${base}.${webp ? "webp" : "jpg"}`, { type: blob.type }));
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

const ItemEditor = ({ section, index, item, onSaved }) => {
  const isCert = section.key === "certificates";
  const fields = isCert ? FIELDS.certificates : FIELDS.packaging;
  const defaults = SITE_CONTENT_DEFAULTS[section.key][index];
  const current = item[section.imageField];

  const initialText = useCallback(
    () => Object.fromEntries(fields.map((f) => [f.name, item[f.name] ?? ""])),
    [fields, item],
  );
  const [text, setText] = useState(initialText);
  const [shown, setShown] = useState(Boolean(item.isAvailable));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const dirtyText = fields.filter((f) => (text[f.name] ?? "") !== (item[f.name] ?? ""));
  const dirtyShown = isCert && shown !== Boolean(item.isAvailable);
  const dirty = dirtyText.length > 0 || dirtyShown || file;

  const pickFile = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setMessage(null);
    try {
      const prepared = await prepareImage(picked, isCert ? 0.9 : 0.8);
      if (prepared.size > 4 * 1024 * 1024) throw new Error("Image is still too large after resizing.");
      setFile(prepared);
      setPreview(URL.createObjectURL(prepared));
      if (isCert) setShown(true);
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  };

  const reset = () => {
    setText(initialText());
    setShown(Boolean(item.isAvailable));
    setFile(null);
    setPreview(null);
    setMessage(null);
  };

  const save = async () => {
    if (isCert && shown && !current && !file) {
      setMessage({ type: "error", text: "Add a certificate image before showing this card." });
      return;
    }
    const form = new FormData();
    for (const f of dirtyText) form.append(f.name, text[f.name]);
    if (dirtyShown) form.append("isAvailable", String(shown));
    if (file) form.append("image", file);
    setSaving(true);
    setMessage(null);
    try {
      await api.put(`/api/content/${section.key}/${index}`, form);
      setFile(null);
      setPreview(null);
      setMessage({ type: "ok", text: "Saved. Live on the site within a minute." });
      onSaved();
    } catch (error) {
      setMessage({ type: "error", text: error.response?.data?.message || "Could not save. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const image = preview || current;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:flex-row">
      <div className="flex w-full flex-col gap-2 md:w-56 md:shrink-0">
        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
          {image ? (
            <img src={image} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="px-3 text-center text-xs text-gray-400">No image (shows “Coming Soon”)</span>
          )}
        </div>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#18234D]/20 px-3 py-2 text-sm font-medium text-[#18234D] hover:bg-[#18234D]/5">
          <ImageUp size={16} />
          {file ? "Choose another" : "Replace photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickFile} />
        </label>
        {file && <p className="text-center text-xs text-[#C67D55]">New photo, not saved yet</p>}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {isCert ? `Card ${index + 1}` : `Step ${index + 1}`}
        </p>

        {isCert && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} />
            Show this certificate (unticked shows “Coming Soon”)
          </label>
        )}

        {fields.map((f) => {
          const value = text[f.name] ?? "";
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
                onChange={(e) => setText((t) => ({ ...t, [f.name]: e.target.value }))}
                className="rounded-lg border border-gray-200 px-3 py-2 text-[15px] focus:border-[#18234D] focus:outline-none"
              />
            </label>
          );
        })}
        <p className="text-xs text-gray-400">Clear a box and save to go back to the original text.</p>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <button
            onClick={save}
            disabled={!dirty || saving}
            className="flex items-center gap-2 rounded-lg bg-[#18234D] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            <Save size={16} />
            {saving ? "Saving…" : "Save"}
          </button>
          {dirty && !saving && (
            <button onClick={reset} className="rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100">
              Cancel
            </button>
          )}
          {message && (
            <span className={`text-sm ${message.type === "ok" ? "text-green-700" : "text-red-600"}`}>
              {message.text}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const SiteContent = () => {
  const [sectionKey, setSectionKey] = useState(SECTIONS[0].key);
  const [overrides, setOverrides] = useState([]);
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  // Bumped when fresh data arrives, so the editors restart from saved values.
  const [loadedAt, setLoadedAt] = useState(0);
  const [restoring, setRestoring] = useState(null);

  const section = SECTIONS.find((s) => s.key === sectionKey);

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
        setLoadedAt(Date.now());
        setError("");
      })
      .catch(() => active && setError("Could not load this section. Check your connection and refresh."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [sectionKey, version]);

  const refresh = () => setVersion((v) => v + 1);

  const switchSection = (key) => {
    if (key === sectionKey) return;
    setLoading(true);
    setOverrides([]);
    setChanges([]);
    setSectionKey(key);
  };

  const restore = async (change) => {
    const what = `${FIELD_NAMES[change.field] || change.field} of ${section.key === "certificates" ? "card" : "step"} ${change.index + 1}`;
    if (!window.confirm(`Put back the earlier ${what}?`)) return;
    setRestoring(change._id);
    try {
      await api.post(`/api/content/history/${change._id}/restore`);
      refresh();
    } catch {
      window.alert("Could not restore. Please try again.");
    } finally {
      setRestoring(null);
    }
  };

  const items = mergeSiteContent(SITE_CONTENT_DEFAULTS[sectionKey], overrides, section.imageField);

  return (
    <AdminLayout>
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div>
          <h1 className="h2 text-[#18234D]">Site Content</h1>
          <p className="mt-1 text-sm text-gray-500">
            Change packaging photos and text, and the certificate cards. Every change is recorded below and can be undone.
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

        <a href={section.page} target="_blank" rel="noreferrer" className="w-fit text-sm text-[#C67D55] underline">
          Open this page on the site ↗
        </a>

        {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : (
          <div className="flex flex-col gap-4">
            {items.map((item, index) => (
              <ItemEditor
                key={`${sectionKey}-${index}-${loadedAt}`}
                section={section}
                index={index}
                item={item}
                onSaved={refresh}
              />
            ))}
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
                    {section.key === "certificates" ? "Card" : "Step"} {change.index + 1} · {FIELD_NAMES[change.field] || change.field}
                  </div>
                  <div className="flex min-w-0 flex-1 items-center gap-2 text-gray-600">
                    <div className="min-w-0 max-w-[45%]">{showValue(change.field, change.before)}</div>
                    <span className="text-gray-400">→</span>
                    <div className="min-w-0 max-w-[45%]">{showValue(change.field, change.after)}</div>
                  </div>
                  <button
                    onClick={() => restore(change)}
                    disabled={restoring === change._id}
                    title="Put back the value before this change"
                    className="flex w-fit items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-[#18234D] ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
                  >
                    <RotateCcw size={14} /> Undo
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default SiteContent;
