import { v2 as cloudinary } from "cloudinary";
import env from "./env.js";

function getCloudinaryCredentials() {
  return {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY || env.CLOUDINARY_API_KEY,
    api_secret:
      process.env.CLOUDINARY_API_SECRET || env.CLOUDINARY_API_SECRET,
  };
}

export function isCloudinaryConfigured() {
  const creds = getCloudinaryCredentials();
  return Boolean(creds.cloud_name && creds.api_key && creds.api_secret);
}

function ensureConfigured() {
  const creds = getCloudinaryCredentials();
  if (!creds.cloud_name || !creds.api_key || !creds.api_secret) {
    const err = new Error("Cloudinary is not configured on the server");
    err.statusCode = 503;
    throw err;
  }

  cloudinary.config(creds);
}

if (isCloudinaryConfigured()) {
  cloudinary.config(getCloudinaryCredentials());
}

export function uploadImageBuffer(buffer, folder = "ecoroute/uploads") {
  ensureConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed"));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function uploadImageDataUri(
  dataUri,
  folder = "ecoroute/uploads"
) {
  ensureConfigured();

  const result = await cloudinary.uploader.upload(dataUri, {
    folder,
    resource_type: "image",
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

export { cloudinary };
export default cloudinary;
