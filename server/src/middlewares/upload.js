import multer from "multer";

// Placeholder Multer memory-storage configuration for Cloudinary uploads.
// File MIME type and size validations will be enforced in feature epics.
const storage = multer.memoryStorage();

export const upload = multer({ storage });

export default upload;
