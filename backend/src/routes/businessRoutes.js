const router = require('express').Router();
const multer = require('multer');

const controller = require('../controllers/businessController');
const { protect } = require('../middleware/auth');

// Stockage temporaire en mémoire.
// Le fichier sera ensuite enregistré dans MongoDB GridFS.
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },

  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error(
        'Format refusé. Utilisez JPG, PNG ou WebP.'
      );

      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  }
});

// Gestion des erreurs Multer
const uploadLogoMiddleware = (req, res, next) => {
  upload.single('logo')(req, res, (error) => {
    if (error) {
      if (
        error instanceof multer.MulterError &&
        error.code === 'LIMIT_FILE_SIZE'
      ) {
        error.message = 'Le logo ne doit pas dépasser 5 Mo.';
        error.status = 400;
      }

      return next(error);
    }

    next();
  });
};

// Route publique pour récupérer un logo GridFS
router.get('/logo/:fileId', controller.getLogo);

// Profil entreprise
router.get('/me', protect, controller.getMine);
router.put('/me', protect, controller.updateMine);

// Importation du logo
router.post(
  '/me/logo',
  protect,
  uploadLogoMiddleware,
  controller.uploadLogo
);

// Localisation GPS
router.put('/me/location', protect, controller.updateLocation);

// Fiches publiques
router.get('/public/:slug', controller.getPublic);
router.post('/public/:slug/scan', controller.registerScan);

router.post('/', protect, controller.createBusiness);

module.exports = router;