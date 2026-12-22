/* Shrinks a photo in the browser before upload: at most 1920px wide, WebP
   (JPEG where WebP output is unsupported). Keeps uploads small and the site
   fast whatever the camera produced. */
export const prepareImage = (file, quality) =>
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
