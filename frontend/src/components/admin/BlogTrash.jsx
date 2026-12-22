import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import api from "../../utils/serviceAPI";

/** Deleted posts, loaded only when opened. */
const BlogTrash = ({ onRestored }) => {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setError("");
      const res = await api.get("/api/blog/trash/all");
      setItems(res.data.blogs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load Trash.");
    }
  };

  const restore = async (id) => {
    try {
      setError("");
      await api.patch(`/api/blog/${id}/restore`);
      setItems((list) => list.filter((b) => b._id !== id));
      onRestored();
    } catch (err) {
      setError(err.response?.data?.message || "Could not restore this blog.");
    }
  };

  return (
    <div className="mt-6 rounded-[24px] border border-[#ECECEC] bg-white p-6 shadow-sm">
      <button type="button" aria-expanded={items !== null} onClick={() => (items ? setItems(null) : load())} className="flex items-center gap-2 text-[15px] font-semibold text-[#141C3A]">
        <Trash2 size={17} /> {items ? "Hide Trash" : "Show Trash"}
      </button>
      {error && <p role="alert" className="mt-3 text-[14px] font-medium text-red-700">{error}</p>}
      {items?.length === 0 && <p className="mt-3 text-[14px] text-[#6D7487]">Trash is empty.</p>}
      {items?.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {items.map((blog) => (
            <li key={blog._id} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAFAFA] px-3 py-2">
              <span className="min-w-0 truncate text-[14px] text-[#141C3A]">{blog.title}</span>
              <button type="button" onClick={() => restore(blog._id)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E5EC] bg-white px-3 py-2 text-[13px] font-semibold text-[#141C3A] hover:bg-slate-50">
                <RotateCcw size={14} /> Restore
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BlogTrash;
