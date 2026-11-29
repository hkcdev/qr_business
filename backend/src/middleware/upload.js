
const multer = require('multer');

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
    fields: 20,
    parts: 30
  },

  fileFilter: (req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      const error = new Error(
        'Format refusé. Formats autorisés : PDF, JPG, PNG et WEBP.'
      );

      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  }
});

module.exports = {
  upload,
  MAX_FILE_SIZE,
  MAX_FILES,
  ALLOWED_MIME_TYPES
};
