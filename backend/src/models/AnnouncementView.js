
const mongoose = require('mongoose');

const announcementViewSchema = new mongoose.Schema({
  announcement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Announcement',
    required: true,
    index: true
  },
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true
  },
  viewedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: false });

announcementViewSchema.index({ business: 1, viewedAt: -1 });

module.exports = mongoose.model('AnnouncementView', announcementViewSchema);
