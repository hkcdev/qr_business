
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // INFORMATIONS PERSONNELLES
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true,
    minlength: 8,
    select: false
  },

  // RÔLES
  role: {
    type: String,
    enum: ['user', 'business', 'admin'],
    default: 'user'
  },

  isActive: {
    type: Boolean,
    default: true
  },

  // VÉRIFICATION DE L'ADRESSE E-MAIL
  // Les anciens comptes restent vérifiés par défaut.
  isEmailVerified: {
    type: Boolean,
    default: true
  },

  emailVerificationCodeHash: {
    type: String,
    select: false
  },

  emailVerificationExpiresAt: {
    type: Date,
    select: false
  },

  emailVerificationAttempts: {
    type: Number,
    default: 0,
    select: false
  },

  emailVerificationLastSentAt: {
    type: Date,
    select: false
  },

  // RÉCUPÉRATION DU MOT DE PASSE
  passwordResetCodeHash: {
    type: String,
    select: false
  },

  passwordResetExpiresAt: {
    type: Date,
    select: false
  },

  passwordResetAttempts: {
    type: Number,
    default: 0,
    select: false
  },

  passwordResetLastSentAt: {
    type: Date,
    select: false
  }

}, {
  timestamps: true
});

// HASHAGE AUTOMATIQUE DU MOT DE PASSE
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  this.password = await bcrypt.hash(this.password, 12);
});

// COMPARAISON DU MOT DE PASSE
userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
