import multer from "multer";

const storage = multer.memoryStorage();

// Only real photo formats reach ImageKit: no SVG/HTML that could carry script.
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.has(file.mimetype)) return cb(null, true);
  const error = new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname);
  error.message = "Only JPG, PNG or WebP images are allowed.";
  return cb(error);
};

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 2 },
  fileFilter,
});

// Site Content saves every changed image of a section at once (at most 6).
export const contentUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 6, fields: 10 },
  fileFilter,
});

export default upload;
