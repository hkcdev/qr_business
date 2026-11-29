const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },

  slogan: {
    type: String,
    trim: true,
    maxlength: 180,
    default: ''
  },

  // URL publique du logo
  logoUrl: {
    type: String,
    trim: true,
    default: ''
  },

  // Identifiant du fichier enregistré dans GridFS
  logoFileId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },

  email: {
    type: String,
    lowercase: true,
    trim: true,
    default: ''
  },

  phone: {
    type: String,
    trim: true,
    default: ''
  },

  address: {
    type: String,
    trim: true,
    default: ''
  },

  category: {
    type: String,
    trim: true,
    default: 'Entreprise'
  },

  slug: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  location: {
    mode: {
      type: String,
      enum: ['fixed', 'live'],
      default: 'fixed'
    },

    latitude: {
      type: Number,
      default: null
    },

    longitude: {
      type: Number,
      default: null
    },

    updatedAt: {
      type: Date,
      default: null
    }
  },

  scans: {
    type: Number,
    default: 0
  },

  isPublished: {
    type: Boolean,
    default: true
  },

  isActive: {
    type: Boolean,
    default: true
  }

}, {
  timestamps: true
});

module.exports = mongoose.model('Business', businessSchema);