import { useEffect, useRef, useState } from "react";
import api from "../../utils/serviceAPI";
import BlogBody from "../../utils/BlogBody";
import { prepareImage } from "../../utils/prepareImage";

// Formatting buttons for the blog body. Each adds the simple marks that
// utils/BlogBody.jsx turns into headings, lists, bold text and links.
const FORMAT_BUTTONS = [
  { label: "Heading", title: "Section heading (## )", kind: "line", mark: "## " },
  { label: "Sub-heading", title: "Smaller heading (### )", kind: "line", mark: "### " },
  { label: "Bold", title: "Bold text (**text**)", kind: "wrap", mark: "**" },
  { label: "• Bullets", title: "Bullet points (- )", kind: "line", mark: "- " },
  { label: "1. Numbered", title: "Numbered points (1. )", kind: "numbered" },
  { label: "Link", title: "Link ([text](https://...))", kind: "link" },
  { label: "Table", title: "Table (| Column | Column |)", kind: "table" },
];

const TABLE_TEMPLATE = "| Column 1 | Column 2 |\n|---|---|\n| Value | Value |";

const BlogFormModal = ({
  isOpen,
  onClose,
  getBlogs,
  editingBlog,
  categories = [],
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "", // Handles assigned category matching standard id values
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(false);
  const contentRef = useRef(null);

  // Apply a formatting button to the selected text in the content box.
  const applyFormat = (button) => {
    const box = contentRef.current;
    if (!box) return;
    const value = formData.content || "";
    const start = box.selectionStart;
    const end = box.selectionEnd;
    let next;
    let selStart;
    let selEnd;

    if (button.kind === "table") {
      // A starter table on its own lines, ready to overwrite.
      const before = start > 0 && value[start - 1] !== "\n" ? "\n\n" : "";
      const block = `${before}${TABLE_TEMPLATE}\n`;
      next = value.slice(0, start) + block + value.slice(end);
      selStart = start + before.length;
      selEnd = selStart + TABLE_TEMPLATE.length;
    } else if (button.kind === "wrap" || button.kind === "link") {
      const picked = value.slice(start, end);
      const text = picked || (button.kind === "link" ? "link text" : "bold text");
      const before = button.kind === "link" ? "[" : button.mark;
      const after = button.kind === "link" ? "](https://)" : button.mark;
      next = value.slice(0, start) + before + text + after + value.slice(end);
      selStart = start + before.length;
      selEnd = selStart + text.length;
    } else {
      // Line marks go at the start of every selected line.
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const lineEnd = value.indexOf("\n", end) === -1 ? value.length : value.indexOf("\n", end);
      const lines = value.slice(lineStart, lineEnd).split("\n");
      let n = 0;
      const marked = lines
        .map((line) => {
          const bare = line.replace(/^(#{2,3}\s+|[-*•]\s+|\d+[.)]\s+)/, "");
          if (!bare.trim()) return line;
          n += 1;
          return (button.kind === "numbered" ? `${n}. ` : button.mark) + bare;
        })
        .join("\n");
      next = value.slice(0, lineStart) + marked + value.slice(lineEnd);
      selStart = lineStart;
      selEnd = lineStart + marked.length;
    }

    setFormData({ ...formData, content: next });
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(selStart, selEnd);
    });
  };

  useEffect(() => {
    if (editingBlog) {
      setFormData({
        title: editingBlog.title || "",
        description: editingBlog.description || "",
        category: editingBlog.category?._id || editingBlog.category || "",
        content: editingBlog.content || "",
      });
    } else {
      setFormData({
        title: "",
        description: "",
        category: "",
        content: "",
      });
      setImage(null);
    }
    setError("");
    setSuccess("");
    setPreview(false);
  }, [editingBlog, isOpen]); // Added isOpen dependency to safely clear form data on close operations

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation Layout Layers
    if (!formData.title.trim()) {
      setError("Please enter blog title");
      return;
    }

    if (!formData.description.trim()) {
      setError("Please enter blog description");
      return;
    }

    if (!formData.category) {
      setError("Please select a valid blog category from the options menu");
      return;
    }

    if (!formData.content.trim()) {
      setError("Please enter blog content");
      return;
    }

    if (!editingBlog && !image) {
      setError("Please select an image for the blog");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const blogData = new FormData();
      blogData.append("title", formData.title.trim());
      blogData.append("description", formData.description.trim());
      blogData.append("category", formData.category); // Pushes the selected option's value back safely
      blogData.append("content", formData.content.trim());

      if (image) {
        // Phone photos are often over the host's 4.5 MB limit; shrink first.
        const prepared = await prepareImage(image, 0.82);
        blogData.append("image", prepared.file);
      }

      // Let the browser set the Content-Type with proper boundary for FormData
      const config = {};

      // UPDATE
      if (editingBlog) {
        await api.put(`/api/blog/${editingBlog._id}`, blogData, config);
        setSuccess("Blog updated successfully!");
      } else {
        // CREATE
        await api.post("/api/blog", blogData, config);
        setSuccess("Blog created successfully!");
      }

      setTimeout(() => {
        getBlogs();
        onClose();

        setFormData({
          title: "",
          description: "",
          category: "",
          content: "",
        });
        setImage(null);
        setError("");
        setSuccess("");
      }, 1500);
    } catch (error) {
      console.error(error);
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-[700px] rounded-[28px] bg-white p-8 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="h2 text-[#141C3A]">
            {editingBlog ? "Update Blog" : "Add Blog"}
          </h2>
          <button
            onClick={onClose}
            className="text-[28px] text-[#8A8FA3] hover:text-[#141C3A] transition-colors"
          >
            ×
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-100 p-4 text-red-700 font-medium text-[14px]">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-xl bg-green-50 border border-green-100 p-4 text-green-700 font-medium text-[14px]">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <input
            type="text"
            name="title"
            placeholder="Blog Title"
            value={formData.title}
            onChange={handleChange}
            required
            className="h-[56px] rounded-2xl border border-[#ECECEC] px-5 outline-none focus:border-[#141C3A] font-medium text-[15px] text-[#141C3A]"
          />

          <textarea
            name="description"
            placeholder="Short Description"
            value={formData.description}
            onChange={handleChange}
            required
            className="min-h-[100px] rounded-2xl border border-[#ECECEC] p-5 outline-none focus:border-[#141C3A] font-medium text-[15px] text-[#141C3A] resize-none"
          />

          {/* DYNAMIC CATEGORIES SELECT DROPDOWN */}
          <div className="flex flex-col gap-1.5 w-full">
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              className="h-[56px] w-full rounded-2xl border border-[#ECECEC] px-5 bg-white outline-none focus:border-[#141C3A] font-medium text-[15px] text-[#141C3A] cursor-pointer appearance-none"
              style={{
                backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236D7487' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 20px center",
                backgroundSize: "16px",
              }}
            >
              <option value="" disabled className="text-gray-400">
                Select a Blog Category
              </option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id || cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {FORMAT_BUTTONS.map((button) => (
                <button
                  key={button.label}
                  type="button"
                  title={button.title}
                  disabled={preview}
                  onClick={() => applyFormat(button)}
                  className={`h-[36px] rounded-full border border-[#ECECEC] px-4 text-[13px] text-[#141C3A] transition-colors hover:border-[#141C3A] disabled:opacity-40 ${button.label === "Bold" ? "font-bold" : "font-medium"}`}
                >
                  {button.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPreview((p) => !p)}
                className="ml-auto h-[36px] rounded-full bg-[#F4F5F8] px-4 text-[13px] font-semibold text-[#141C3A] transition-colors hover:bg-[#E9EBF1]"
              >
                {preview ? "Back to editing" : "Preview"}
              </button>
            </div>

            {preview ? (
              <article
                className="min-h-[320px] space-y-6 rounded-2xl border border-[#ECECEC] p-5 text-[15px] leading-[28px] text-[#4a4a4a]"
                style={{ fontFamily: "var(--font-albert)", fontWeight: 400 }}
              >
                <BlogBody text={formData.content} />
              </article>
            ) : (
              <textarea
                ref={contentRef}
                name="content"
                placeholder="Blog Content"
                value={formData.content}
                onChange={handleChange}
                required
                className="min-h-[320px] rounded-2xl border border-[#ECECEC] p-5 outline-none focus:border-[#141C3A] font-medium text-[15px] text-[#141C3A]"
              />
            )}

            <p className="text-[12px] leading-[1.6] text-[#6D7487]">
              Select text, then press a button. Or type: <b>## </b>heading, <b>### </b>sub-heading, <b>- </b>bullet,{" "}
              <b>1. </b>numbered, <b>**bold**</b>, <b>[text](https://link)</b>. Leave an empty line between paragraphs.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-[#CBD5E1] p-5 hover:bg-[#FAFAFA] transition-colors">
            <label className="cursor-pointer block">
              <input
                type="file"
                onChange={(e) => setImage(e.target.files[0])}
                accept="image/*"
                className="hidden"
              />
              <div className="text-center">
                {image ? (
                  <p className="text-emerald-600 font-semibold text-[14px]">
                    ✓ Selected: {image.name}
                  </p>
                ) : (
                  <p className="text-[#6D7487] text-[14px] font-medium">
                    Click to upload alternative thumbnail image file
                  </p>
                )}
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-[56px] rounded-full bg-[#141C3A] text-white text-[15px] font-semibold tracking-wide shadow-md transition-all hover:bg-[#1f2a52] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]"
          >
            {loading
              ? "Please wait..."
              : editingBlog
                ? "Update Blog Entry"
                : "Create Blog Entry"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BlogFormModal;
