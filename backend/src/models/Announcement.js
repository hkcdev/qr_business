const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  gridFsId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  originalName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255
  },

  mimeType: {
    type: String,
    required: true,
    enum: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp'
    ]
  },

  size: {
    type: Number,
    required: true,
    min: 1,
    max: 10 * 1024 * 1024
  },

  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const announcementSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 150
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 5000
  },

  category: {
    type: String,
    required: true,
    trim: true,
    index: true
  },

  type: {
    type: String,
    required: true,
    trim: true
  },

  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  visibility: {
    type: String,
    enum: ['public', 'sector'],
    default: 'public',
    index: true
  },

  location: {
    type: String,
    trim: true,
    default: ''
  },

  // Pièces jointes stockées dans MongoDB GridFS
  attachments: {
    type: [attachmentSchema],
    default: [],
    validate: {
      validator: function (files) {
        return files.length <= 5;
      },
      message: 'Une annonce ne peut pas contenir plus de 5 fichiers.'
    }
  },

  expiresAt: {
    type: Date,
    default: null,
    index: true
  },

  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
    index: true
  },

  publishedAt: {
    type: Date,
    default: null
  },

  views: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

announcementSchema.index({
  category: 1,
  visibility: 1,
  status: 1,
  createdAt: -1
});

announcementSchema.index({
  business: 1,
  createdAt: -1
});

module.exports = mongoose.model('Announcement', announcementSchema);