import imagekit from "./imagekit.js";

/* Uploads one admin-supplied site-content image to ImageKit and returns its
   URL. Old files are never deleted: the change history may restore them.
   Tests swap the uploader so they never reach ImageKit. */
const imagekitUpload = async (file) => {
  const uploaded = await imagekit.upload({
    file: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
    fileName: `${Date.now()}-${file.originalname}`,
    folder: "/site-content",
  });
  return uploaded.url;
};

let uploader = imagekitUpload;

export const uploadContentImage = (file) => uploader(file);

export const setContentUploader = (fn) => {
  uploader = fn || imagekitUpload;
};
