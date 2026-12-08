import multer from "multer";

const storage = multer.memoryStorage();

// Only real photo formats reach ImageKit: no SVG/HTML that could carry script.
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 2 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) return cb(null, true);
    const error = new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname);
    error.message = "Only JPG, PNG or WebP images are allowed.";
    return cb(error);
  },
});

export default upload;
