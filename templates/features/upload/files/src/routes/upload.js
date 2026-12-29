import { Router } from "express";
import multer from "multer";

export const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE,
    files: 1,
  },
  fileFilter(_req, file, callback) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const error = new Error(
        "Type de fichier non autorisé. Types acceptés : image/jpeg, image/png, image/webp, image/gif, application/pdf."
      );
      error.code = "UNSUPPORTED_FILE_TYPE";
      error.statusCode = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

function uploadSingleFile(req, res, next) {
  upload.single("file")(req, res, (error) => {
    if (!error) {
      return next();
    }
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: `Le fichier dépasse la taille maximale autorisée de ${
            MAX_UPLOAD_SIZE / (1024 * 1024)
          } Mo.`,
          status: 413,
          code: error.code,
        });
      }
      return res.status(400).json({
        success: false,
        message: `Requête d'upload invalide : ${error.message}`,
        status: 400,
        code: error.code,
      });
    }
    return res.status(400).json({
      success: false,
      message: error.message,
      status: 400,
      code: error.code ?? "UPLOAD_ERROR",
    });
  });
}

const router = Router();

router.post("/upload", uploadSingleFile, (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Aucun fichier fourni. Envoyez un fichier dans le champ "file".',
      status: 400,
      code: "FILE_REQUIRED",
    });
  }
  return res.status(200).json({
    success: true,
    data: {
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    },
  });
});

export default router;
