import { processImageUpload } from "./upload.service.js";

export async function uploadImage(req, res, next) {
  try {
    const result = await processImageUpload({
      file: req.file,
      imageBase64: req.body?.imageBase64,
      folder: req.body?.folder,
      userRole: req.user?.role,
    });

    return res.status(201).json({
      success: true,
      url: result.url,
      publicId: result.publicId,
    });
  } catch (error) {
    return next(error);
  }
}
