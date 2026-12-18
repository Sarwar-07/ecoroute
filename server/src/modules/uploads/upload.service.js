import {
  isCloudinaryConfigured,
  uploadImageBuffer,
  uploadImageDataUri,
} from "../../config/cloudinary.js";

const DATA_URI_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;

function sanitizeFolder(folder) {
  if (!folder || typeof folder !== "string") {
    return "ecoroute/categories";
  }

  const cleaned = folder
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/^\/+|\/+$/g, "");

  if (!cleaned) {
    return "ecoroute/categories";
  }

  return cleaned.startsWith("ecoroute/") ? cleaned : `ecoroute/${cleaned}`;
}

export async function processImageUpload({ file, imageBase64, folder }) {
  if (!isCloudinaryConfigured()) {
    const err = new Error("Cloudinary is not configured on the server");
    err.statusCode = 503;
    throw err;
  }

  const targetFolder = sanitizeFolder(folder);

  if (file?.buffer) {
    return uploadImageBuffer(file.buffer, targetFolder);
  }

  if (typeof imageBase64 === "string" && imageBase64.trim()) {
    const trimmed = imageBase64.trim();
    if (!DATA_URI_IMAGE_REGEX.test(trimmed)) {
      const err = new Error(
        "Invalid base64 image payload. Expected a data:image/*;base64 string."
      );
      err.statusCode = 400;
      throw err;
    }
    return uploadImageDataUri(trimmed, targetFolder);
  }

  const err = new Error(
    "No image provided. Send a multipart 'image' file or 'imageBase64' payload."
  );
  err.statusCode = 400;
  throw err;
}
