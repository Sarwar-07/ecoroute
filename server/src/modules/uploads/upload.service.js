import {
  isCloudinaryConfigured,
  uploadImageBuffer,
  uploadImageDataUri,
} from "../../config/cloudinary.js";

const DATA_URI_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

const DEFAULT_FOLDER_BY_ROLE = {
  customer: "ecoroute/avatars",
  operator: "ecoroute/proofs",
  admin: "ecoroute/categories",
};

const FOLDER_ALLOWED_ROLES = {
  "ecoroute/avatars": new Set(["customer", "operator", "admin"]),
  "ecoroute/categories": new Set(["admin"]),
  "ecoroute/proofs": new Set(["operator", "admin"]),
};

function resolveTargetFolder(folder, userRole) {
  const role = String(userRole || "customer").toLowerCase();
  const fallback = DEFAULT_FOLDER_BY_ROLE[role] || "ecoroute/avatars";

  if (!folder || typeof folder !== "string" || !folder.trim()) {
    return fallback;
  }

  let cleaned = folder
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();

  if (!cleaned) {
    return fallback;
  }

  if (!cleaned.startsWith("ecoroute/")) {
    cleaned = `ecoroute/${cleaned}`;
  }

  if (cleaned === "ecoroute/collections") {
    cleaned = "ecoroute/proofs";
  }

  const allowedRoles = FOLDER_ALLOWED_ROLES[cleaned];
  if (!allowedRoles) {
    const err = new Error(
      "Invalid upload folder. Allowed folders: ecoroute/avatars, ecoroute/categories, ecoroute/proofs."
    );
    err.statusCode = 400;
    throw err;
  }

  if (!allowedRoles.has(role)) {
    const err = new Error(
      `Forbidden: role '${role}' cannot upload to '${cleaned}'`
    );
    err.statusCode = 403;
    throw err;
  }

  return cleaned;
}

export async function processImageUpload({
  file,
  imageBase64,
  folder,
  userRole,
}) {
  if (!isCloudinaryConfigured()) {
    const err = new Error("Cloudinary is not configured on the server");
    err.statusCode = 503;
    throw err;
  }

  const targetFolder = resolveTargetFolder(folder, userRole);

  if (file?.buffer) {
    return uploadImageBuffer(file.buffer, targetFolder);
  }

  if (typeof imageBase64 === "string" && imageBase64.trim()) {
    const trimmed = imageBase64.trim();
    if (!DATA_URI_IMAGE_REGEX.test(trimmed)) {
      const err = new Error(
        "Invalid base64 image payload. Expected JPG, PNG, or WebP data URI."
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
