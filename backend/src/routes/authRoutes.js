
const router = require('express').Router();
const rateLimit = require('express-rate-limit');

const controller = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Limitation des demandes de codes
const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Trop de demandes. Réessayez dans quelques minutes.'
  }
});

// Limitation des tentatives de connexion
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Trop de tentatives de connexion. Réessayez dans quelques minutes.'
  }
});

// INSCRIPTION
router.post('/register', verificationLimiter, controller.register);

// VÉRIFICATION E-MAIL
router.post('/verify-email', verificationLimiter, controller.verifyEmail);

// RENVOI DU CODE
router.post('/resend-verification', verificationLimiter, controller.resendVerification);

// CONNEXION
router.post('/login', loginLimiter, controller.login);

// MOT DE PASSE OUBLIÉ
router.post('/forgot-password', verificationLimiter, controller.forgotPassword);

// NOUVEAU MOT DE PASSE
router.post('/reset-password', verificationLimiter, controller.resetPassword);

// INFORMATIONS DU COMPTE
router.get('/me', protect, controller.me);

module.exports = router;
