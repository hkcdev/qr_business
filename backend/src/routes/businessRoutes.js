
const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const controller = require('../controllers/businessController');
const { protect } = require('../middleware/auth');

// Dossier de stockage des logos
const logoDirectory = path.join(__dirname, '../../uploads/logos');

if (!fs.existsSync(logoDirectory)) {
  fs.mkdirSync(logoDirectory, { recursive: true });
}

// Configuration de Multer
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, logoDirectory);
  },

  filename: (_req, file, cb) => {
    const extension = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    }[file.mimetype];

    const filename = `logo-${Date.now()}-${require('crypto').randomBytes(6).toString('hex')}${extension}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error('Format refusé. Utilisez JPG, PNG ou WebP.');
      error.status = 400;
      return cb(error);
    }

    cb(null, true);
  }
});

// Gestion des erreurs d'importation
const uploadLogoMiddleware = (req, res, next) => {
  upload.single('logo')(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        error.message = 'Le logo ne doit pas dépasser 5 Mo.';
        error.status = 400;
      }

      return next(error);
    }

    next();
  });
};

// Profil entreprise
router.get('/me', protect, controller.getMine);
router.put('/me', protect, controller.updateMine);

// Importation du logo
router.post('/me/logo', protect, uploadLogoMiddleware, controller.uploadLogo);

// Localisation GPS
router.put('/me/location', protect, controller.updateLocation);

// Fiches publiques
router.get('/public/:slug', controller.getPublic);
router.post('/public/:slug/scan', controller.registerScan);

router.post('/', protect, controller.createBusiness);

module.exports = router;
