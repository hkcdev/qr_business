
const crypto = require('crypto');

const User = require('../models/User');
const Business = require('../models/Business');
const createToken = require('../utils/token');

const {
  sendVerificationCode,
  sendPasswordResetCode
} = require('../utils/email');

const CODE_DURATION = 10 * 60 * 1000;
const RESEND_DELAY = 60 * 1000;
const MAX_ATTEMPTS = 5;

function safeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified
  };
}

function normalizeEmail(email) {
  return String(email || '').toLowerCase().trim();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Génération d'un code numérique à 6 chiffres
function generateCode() {
  return crypto.randomInt(0, 1000000)
    .toString()
    .padStart(6, '0');
}

// Hachage du code avec une clé secrète du serveur
function hashCode(code) {
  if (!process.env.JWT_SECRET ||
      process.env.JWT_SECRET === 'REMPLACER_PAR_UNE_CLE_ALEATOIRE_LONGUE') {
    throw new Error('JWT_SECRET doit être configuré correctement.');
  }

  return crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(String(code))
    .digest('hex');
}

function isCodeValid(userHash, code) {
  if (!userHash || !/^\d{6}$/.test(String(code || ''))) {
    return false;
  }

  const expected = Buffer.from(userHash, 'hex');
  const received = Buffer.from(hashCode(code), 'hex');

  return expected.length === received.length &&
    crypto.timingSafeEqual(expected, received);
}

function isExpired(expiration) {
  return !expiration || expiration.getTime() <= Date.now();
}

function clearVerificationCode(user) {
  user.emailVerificationCodeHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  user.emailVerificationAttempts = 0;
  user.emailVerificationLastSentAt = undefined;
}

function clearResetCode(user) {
  user.passwordResetCodeHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.passwordResetAttempts = 0;
  user.passwordResetLastSentAt = undefined;
}

// Vérification du délai avant un nouvel envoi
function canResend(lastSentAt) {
  if (!lastSentAt) return true;

  return Date.now() - lastSentAt.getTime() >= RESEND_DELAY;
}

// =====================================================
// INSCRIPTION
// =====================================================

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof password !== 'string' ||
      !email
    ) {
      return res.status(400).json({
        message: 'Nom, e-mail et mot de passe sont obligatoires.'
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        message: 'Le nom ne doit pas dépasser 100 caractères.'
      });
    }

    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: 'Adresse e-mail invalide.'
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: 'Le mot de passe doit contenir entre 8 et 128 caractères.'
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Cette adresse e-mail est déjà utilisée.'
      });
    }

    const code = generateCode();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'user',
      isActive: true,
      isEmailVerified: false,
      emailVerificationCodeHash: hashCode(code),
      emailVerificationExpiresAt: new Date(Date.now() + CODE_DURATION),
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: new Date()
    });

    try {
      await sendVerificationCode(
        user.email,
        user.name,
        code
      );
    } catch (emailError) {
      await User.deleteOne({ _id: user._id });
      throw emailError;
    }

    return res.status(201).json({
      message: 'Compte créé. Un code de vérification a été envoyé à votre adresse e-mail.',
      verificationRequired: true,
      email: user.email
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Cette adresse e-mail est déjà utilisée.'
      });
    }

    next(error);
  }
};

// =====================================================
// VÉRIFICATION DE L'ADRESSE E-MAIL
// =====================================================

exports.verifyEmail = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const code = String(req.body.code || '');

    if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({
        message: 'Adresse e-mail ou code invalide.'
      });
    }

    const user = await User.findOne({ email })
      .select(
        '+emailVerificationCodeHash ' +
        '+emailVerificationExpiresAt ' +
        '+emailVerificationAttempts'
      );

    if (!user || !user.isActive) {
      return res.status(400).json({
        message: 'Code invalide ou expiré.'
      });
    }

    if (user.isEmailVerified) {
      return res.json({
        message: 'Cette adresse e-mail est déjà vérifiée.'
      });
    }

    if (
      !user.emailVerificationCodeHash ||
      isExpired(user.emailVerificationExpiresAt)
    ) {
      clearVerificationCode(user);
      await user.save();

      return res.status(400).json({
        message: 'Le code a expiré. Demandez un nouveau code.'
      });
    }

    if (user.emailVerificationAttempts >= MAX_ATTEMPTS) {
      clearVerificationCode(user);
      await user.save();

      return res.status(429).json({
        message: 'Nombre maximum de tentatives atteint. Demandez un nouveau code.'
      });
    }

    if (!isCodeValid(user.emailVerificationCodeHash, code)) {
      user.emailVerificationAttempts += 1;
      await user.save();

      return res.status(400).json({
        message: 'Code de vérification incorrect.'
      });
    }

    user.isEmailVerified = true;
    clearVerificationCode(user);

    await user.save();

    return res.json({
      message: 'Adresse e-mail vérifiée avec succès.',
      token: createToken(user),
      user: safeUser(user)
    });

  } catch (error) {
    next(error);
  }
};

// =====================================================
// RENVOI DU CODE DE VÉRIFICATION
// =====================================================

exports.resendVerification = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: 'Adresse e-mail invalide.'
      });
    }

    const user = await User.findOne({ email })
      .select('+emailVerificationLastSentAt');

    if (!user || !user.isActive || user.isEmailVerified) {
      return res.json({
        message: 'Si un compte non vérifié correspond à cette adresse, un nouveau code sera envoyé.'
      });
    }

    if (!canResend(user.emailVerificationLastSentAt)) {
      return res.status(429).json({
        message: 'Veuillez attendre 60 secondes avant de demander un nouveau code.'
      });
    }

    const code = generateCode();

    user.emailVerificationCodeHash = hashCode(code);
    user.emailVerificationExpiresAt = new Date(Date.now() + CODE_DURATION);
    user.emailVerificationAttempts = 0;
    user.emailVerificationLastSentAt = new Date();

    await user.save();

    try {
      await sendVerificationCode(user.email, user.name, code);
    } catch (error) {
      clearVerificationCode(user);
      await user.save();
      throw error;
    }

    return res.json({
      message: 'Un nouveau code de vérification a été envoyé.'
    });

  } catch (error) {
    next(error);
  }
};

// =====================================================
// CONNEXION
// =====================================================

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: normalizeEmail(email)
    }).select('+password');

    if (
      !user ||
      !(await user.comparePassword(
        typeof password === 'string' ? password : ''
      ))
    ) {
      return res.status(401).json({
        message: 'E-mail ou mot de passe incorrect.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Ce compte a été désactivé.'
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        verificationRequired: true,
        email: user.email,
        message: 'Veuillez vérifier votre adresse e-mail avant de vous connecter.'
      });
    }

    return res.json({
      token: createToken(user),
      user: safeUser(user)
    });

  } catch (error) {
    next(error);
  }
};

// =====================================================
// MOT DE PASSE OUBLIÉ
// =====================================================

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);

    const neutralResponse = {
      message: 'Si un compte vérifié correspond à cette adresse, un code de récupération sera envoyé.'
    };

    if (!isValidEmail(email)) {
      return res.json(neutralResponse);
    }

    const user = await User.findOne({
      email,
      isActive: true,
      isEmailVerified: true
    }).select('+passwordResetLastSentAt');

    if (!user) {
      return res.json(neutralResponse);
    }

    if (!canResend(user.passwordResetLastSentAt)) {
      return res.json(neutralResponse);
    }

    const code = generateCode();

    user.passwordResetCodeHash = hashCode(code);
    user.passwordResetExpiresAt = new Date(Date.now() + CODE_DURATION);
    user.passwordResetAttempts = 0;
    user.passwordResetLastSentAt = new Date();

    await user.save();

    try {
      await sendPasswordResetCode(user.email, user.name, code);
    } catch (error) {
      clearResetCode(user);
      await user.save();
      throw error;
    }

    return res.json(neutralResponse);

  } catch (error) {
    next(error);
  }
};

// =====================================================
// RÉINITIALISATION DU MOT DE PASSE
// =====================================================

exports.resetPassword = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const code = String(req.body.code || '');
    const newPassword = req.body.newPassword;

    if (
      !isValidEmail(email) ||
      !/^\d{6}$/.test(code) ||
      typeof newPassword !== 'string' ||
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return res.status(400).json({
        message: 'Informations invalides. Vérifiez le code et le nouveau mot de passe.'
      });
    }

    const user = await User.findOne({
      email,
      isActive: true,
      isEmailVerified: true
    }).select(
      '+passwordResetCodeHash ' +
      '+passwordResetExpiresAt ' +
      '+passwordResetAttempts'
    );

    if (!user || !user.passwordResetCodeHash) {
      return res.status(400).json({
        message: 'Code invalide ou expiré.'
      });
    }

    if (isExpired(user.passwordResetExpiresAt)) {
      clearResetCode(user);
      await user.save();

      return res.status(400).json({
        message: 'Le code a expiré. Demandez un nouveau code.'
      });
    }

    if (user.passwordResetAttempts >= MAX_ATTEMPTS) {
      clearResetCode(user);
      await user.save();

      return res.status(429).json({
        message: 'Nombre maximum de tentatives atteint. Demandez un nouveau code.'
      });
    }

    if (!isCodeValid(user.passwordResetCodeHash, code)) {
      user.passwordResetAttempts += 1;
      await user.save();

      return res.status(400).json({
        message: 'Code de récupération incorrect.'
      });
    }

    user.password = newPassword;
    clearResetCode(user);

    await user.save();

    return res.json({
      message: 'Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter.'
    });

  } catch (error) {
    next(error);
  }
};

// =====================================================
// INFORMATIONS DU COMPTE CONNECTÉ
// =====================================================

exports.me = async (req, res, next) => {
  try {
    const business = await Business.findOne({
      owner: req.user._id
    });

    res.json({
      user: safeUser(req.user),
      business: business || null
    });

  } catch (error) {
    next(error);
  }
};
