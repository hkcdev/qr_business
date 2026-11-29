const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const Business = require('../models/Business');
const { getSectorConfig } = require('../config/announcementFields');
const AnnouncementView = require('../models/AnnouncementView');
const {
  deleteAnnouncementFiles
} = require('./announcementAttachmentController');

function getPagination(req) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

function getActiveFilter() {
  return {
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: new Date() } }
    ]
  };
}

function validateDetails(details, config) {
  if (details === undefined || details === null) {
    return { valid: true, value: {} };
  }

  if (typeof details !== 'object' || Array.isArray(details)) {
    return { valid: false, message: 'Les informations complémentaires sont invalides.' };
  }

  const allowedKeys = new Set(config.fields.map(field => field.key));

  for (const key of Object.keys(details)) {
    if (!allowedKeys.has(key)) {
      return {
        valid: false,
        message: `Le champ "${key}" n'est pas autorisé pour ce secteur.`
      };
    }
  }

  const clean = {};

  for (const field of config.fields) {
    const rawValue = details[field.key];

    if (rawValue === undefined || rawValue === null || rawValue === '') {
      continue;
    }

    if (field.type === 'number') {
      const number = Number(rawValue);

      if (!Number.isFinite(number) || number < 0) {
        return {
          valid: false,
          message: `La valeur du champ "${field.label}" doit être un nombre positif.`
        };
      }

      clean[field.key] = number;
      continue;
    }

    if (field.type === 'date') {
      const date = new Date(rawValue);

      if (Number.isNaN(date.getTime())) {
        return {
          valid: false,
          message: `La date du champ "${field.label}" est invalide.`
        };
      }

      clean[field.key] = date;
      continue;
    }

    const value = String(rawValue).trim();

    if (value.length > 500) {
      return {
        valid: false,
        message: `Le champ "${field.label}" est trop long.`
      };
    }

    clean[field.key] = value;
  }

  return { valid: true, value: clean };
}

function validateType(type, config) {
  return typeof type === 'string' && config.types.includes(type.trim());
}

async function findOwnerBusiness(userId) {
  return Business.findOne({ owner: userId });
}

// GET /api/announcements/config
async function getAnnouncementConfig(req, res) {
  try {
    const business = await findOwnerBusiness(req.user._id);

    if (!business) {
      return res.status(404).json({
        message: 'Aucune entreprise associée à ce compte.'
      });
    }

    const config = getSectorConfig(business.category);

    return res.json({
      category: business.category,
      types: config.types,
      fields: config.fields
    });
  } catch (error) {
    console.error('getAnnouncementConfig:', error);

    return res.status(500).json({
      message: 'Impossible de charger le formulaire des annonces.'
    });
  }
}

// POST /api/announcements
async function createAnnouncement(req, res) {
  try {
    const business = await findOwnerBusiness(req.user._id);

    if (!business || !business.isActive) {
      return res.status(403).json({
        message: 'Votre entreprise ne peut pas publier d’annonce.'
      });
    }

    const {
      title,
      description,
      type,
      details,
      visibility,
      location,
      expiresAt,
      status
    } = req.body;

    if (!title || !description || !type) {
      return res.status(400).json({
        message: 'Le titre, la description et le type sont obligatoires.'
      });
    }

    if (typeof title !== 'string' || title.trim().length > 150) {
      return res.status(400).json({
        message: 'Le titre est invalide ou trop long.'
      });
    }

    if (typeof description !== 'string' || description.trim().length > 5000) {
      return res.status(400).json({
        message: 'La description est invalide ou trop longue.'
      });
    }

    if (!['public', 'sector'].includes(visibility || 'public')) {
      return res.status(400).json({
        message: 'La visibilité sélectionnée est invalide.'
      });
    }

    const config = getSectorConfig(business.category);

    if (!validateType(type, config)) {
      return res.status(400).json({
        message: 'Le type d’annonce ne correspond pas à votre secteur d’activité.'
      });
    }

    const checkedDetails = validateDetails(details, config);

    if (!checkedDetails.valid) {
      return res.status(400).json({
        message: checkedDetails.message
      });
    }

    let expiration = null;

    if (expiresAt) {
      expiration = new Date(expiresAt);

      if (Number.isNaN(expiration.getTime()) || expiration <= new Date()) {
        return res.status(400).json({
          message: 'La date d’expiration doit être une date future valide.'
        });
      }
    }

    const announcementStatus = status === 'draft' ? 'draft' : 'published';

    const announcement = await Announcement.create({
      business: business._id,
      owner: req.user._id,
      title: title.trim(),
      description: description.trim(),
      category: business.category,
      type: type.trim(),
      details: checkedDetails.value,
      visibility: visibility || 'public',
      location: typeof location === 'string' ? location.trim().slice(0, 200) : '',
      expiresAt: expiration,
      status: announcementStatus,
      publishedAt: announcementStatus === 'published' ? new Date() : null
    });

    return res.status(201).json({
      message: announcementStatus === 'published'
        ? 'Votre annonce a été publiée.'
        : 'Votre annonce a été enregistrée en brouillon.',
      announcement
    });
  } catch (error) {
    console.error('createAnnouncement:', error);

    return res.status(500).json({
      message: 'Impossible de créer cette annonce.'
    });
  }
}

// GET /api/announcements/mine
async function getMyAnnouncements(req, res) {
  try {
    const { page, limit, skip } = getPagination(req);

    const filter = { owner: req.user._id };

    const [announcements, total] = await Promise.all([
      Announcement.find(filter)
        .populate('business', 'name logoUrl slug category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Announcement.countDocuments(filter)
    ]);

    return res.json({
      announcements,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('getMyAnnouncements:', error);

    return res.status(500).json({
      message: 'Impossible de récupérer vos annonces.'
    });
  }
}

// GET /api/announcements/public
async function getPublicAnnouncements(req, res) {
  try {
    const { page, limit, skip } = getPagination(req);

    const filter = {
      visibility: 'public',
      status: 'published',
      ...getActiveFilter()
    };

    const [announcements, total] = await Promise.all([
      Announcement.find(filter)
        .populate('business', 'name logoUrl slug category')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Announcement.countDocuments(filter)
    ]);

    return res.json({
      announcements,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('getPublicAnnouncements:', error);

    return res.status(500).json({
      message: 'Impossible de récupérer les annonces publiques.'
    });
  }
}


// GET /api/announcements/public/business/:slug
// Récupérer les annonces publiques d'une entreprise précise
async function getBusinessPublicAnnouncements(req, res) {
  try {
    const { page, limit, skip } = getPagination(req);
    const { slug } = req.params;

    // Vérifier que l'entreprise existe et est publiée
    const business = await Business.findOne({
      slug,
      isPublished: true,
      isActive: true
    }).select('_id name logoUrl slug category');

    if (!business) {
      return res.status(404).json({
        message: 'Cette entreprise est introuvable ou indisponible.'
      });
    }

    // Ne récupérer que les annonces publiques publiées et non expirées
    const filter = {
      business: business._id,
      visibility: 'public',
      status: 'published',
      ...getActiveFilter()
    };

    const [announcements, total] = await Promise.all([
      Announcement.find(filter)
        .populate('business', 'name logoUrl slug category')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Announcement.countDocuments(filter)
    ]);

    return res.json({
      business,
      announcements,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('getBusinessPublicAnnouncements:', error);

    return res.status(500).json({
      message: 'Impossible de récupérer les annonces de cette entreprise.'
    });
  }
}

// GET /api/announcements/sector
async function getSectorAnnouncements(req, res) {
  try {
    const business = await findOwnerBusiness(req.user._id);

    if (!business) {
      return res.status(404).json({
        message: 'Aucune entreprise associée à ce compte.'
      });
    }

    const { page, limit, skip } = getPagination(req);

    const filter = {
      category: business.category,
      visibility: 'sector',
      status: 'published',
      ...getActiveFilter()
    };

    const [announcements, total] = await Promise.all([
      Announcement.find(filter)
        .populate('business', 'name logoUrl slug category')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Announcement.countDocuments(filter)
    ]);

    return res.json({
      category: business.category,
      announcements,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('getSectorAnnouncements:', error);

    return res.status(500).json({
      message: 'Impossible de récupérer les annonces sectorielles.'
    });
  }
}

// PUT /api/announcements/:id
async function updateAnnouncement(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Identifiant d’annonce invalide.'
      });
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce introuvable ou accès non autorisé.'
      });
    }

    const business = await findOwnerBusiness(req.user._id);

    if (!business) {
      return res.status(404).json({
        message: 'Entreprise introuvable.'
      });
    }

    const config = getSectorConfig(business.category);
    const {
      title,
      description,
      type,
      details,
      visibility,
      location,
      expiresAt,
      status
    } = req.body;

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim() || title.trim().length > 150) {
        return res.status(400).json({ message: 'Titre invalide.' });
      }

      announcement.title = title.trim();
    }

    if (description !== undefined) {
      if (
        typeof description !== 'string' ||
        !description.trim() ||
        description.trim().length > 5000
      ) {
        return res.status(400).json({ message: 'Description invalide.' });
      }

      announcement.description = description.trim();
    }

    if (type !== undefined) {
      if (!validateType(type, config)) {
        return res.status(400).json({
          message: 'Le type d’annonce ne correspond pas à votre secteur.'
        });
      }

      announcement.type = type.trim();
    }

    if (details !== undefined) {
      const checkedDetails = validateDetails(details, config);

      if (!checkedDetails.valid) {
        return res.status(400).json({
          message: checkedDetails.message
        });
      }

      announcement.details = checkedDetails.value;
      announcement.markModified('details');
    }

    if (visibility !== undefined) {
      if (!['public', 'sector'].includes(visibility)) {
        return res.status(400).json({
          message: 'Visibilité invalide.'
        });
      }

      announcement.visibility = visibility;
    }

    if (location !== undefined) {
      if (typeof location !== 'string' || location.length > 200) {
        return res.status(400).json({ message: 'Lieu invalide.' });
      }

      announcement.location = location.trim();
    }

    if (expiresAt !== undefined) {
      if (expiresAt === null || expiresAt === '') {
        announcement.expiresAt = null;
      } else {
        const expiration = new Date(expiresAt);

        if (Number.isNaN(expiration.getTime()) || expiration <= new Date()) {
          return res.status(400).json({
            message: 'La date d’expiration doit être une date future valide.'
          });
        }

        announcement.expiresAt = expiration;
      }
    }

    if (status !== undefined) {
      if (!['draft', 'published', 'archived'].includes(status)) {
        return res.status(400).json({ message: 'Statut invalide.' });
      }

      announcement.status = status;

      if (status === 'published' && !announcement.publishedAt) {
        announcement.publishedAt = new Date();
      }
    }

    // Le secteur reste toujours celui de l'entreprise propriétaire.
    announcement.category = business.category;
    announcement.business = business._id;

    await announcement.save();

    return res.json({
      message: 'Annonce mise à jour avec succès.',
      announcement
    });
  } catch (error) {
    console.error('updateAnnouncement:', error);

    return res.status(500).json({
      message: 'Impossible de modifier cette annonce.'
    });
  }
}

// DELETE /api/announcements/:id
async function deleteAnnouncement(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Identifiant de l’annonce invalide.'
      });
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce introuvable ou accès refusé.'
      });
    }

    // Supprimer d'abord les fichiers dans MongoDB GridFS.
    await deleteAnnouncementFiles(announcement);

    // Supprimer ensuite l'annonce.
    await Announcement.deleteOne({
      _id: announcement._id,
      owner: req.user._id
    });

    return res.json({
      message: 'Annonce et pièces jointes supprimées avec succès.'
    });

  } catch (error) {
    console.error(
      'Erreur suppression annonce :',
      error
    );

    return res.status(500).json({
      message: 'Impossible de supprimer cette annonce et ses fichiers.'
    });
  }
}

// GET /api/announcements/mine/:id
async function getMyAnnouncementById(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Identifiant d’annonce invalide.'
      });
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      owner: req.user._id
    }).populate('business', 'name logoUrl slug category');

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce introuvable.'
      });
    }

    return res.json({ announcement });
  } catch (error) {
    console.error('getMyAnnouncementById:', error);

    return res.status(500).json({
      message: 'Impossible de récupérer cette annonce.'
    });
  }
}


// Enregistrer une consultation d'annonce publique
async function viewPublicAnnouncement(req, res) {
  try {
    const announcement = await Announcement.findOne({
      _id: req.params.id,
      visibility: 'public',
      status: 'published',
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } }
      ]
    }).populate('business', 'name logoUrl category');

    if (!announcement) {
      return res.status(404).json({
        message: 'Cette annonce est introuvable ou n’est plus disponible.'
      });
    }

    await Promise.all([
      AnnouncementView.create({
        announcement: announcement._id,
        business: announcement.business._id
      }),
      Announcement.updateOne(
        { _id: announcement._id },
        { $inc: { views: 1 } }
      )
    ]);

    return res.json({ announcement });
  } catch (error) {
    console.error('viewPublicAnnouncement:', error);
    return res.status(500).json({
      message: 'Impossible de consulter cette annonce.'
    });
  }
}


// Statistiques des annonces de l'entreprise connectée
async function getAnnouncementStats(req, res) {
  try {
    const business = await Business.findOne({
      owner: req.user._id
    });

    if (!business) {
      return res.status(404).json({
        message: 'Aucune entreprise associée à ce compte.'
      });
    }

    const announcements = await Announcement.find({
      business: business._id
    })
      .select('title status visibility views createdAt publishedAt')
      .sort({ views: -1, createdAt: -1 });

    const totalViews = announcements.reduce(
      (total, item) => total + (item.views || 0),
      0
    );

    const publishedCount = announcements.filter(
      item => item.status === 'published'
    ).length;

    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailyViews = await AnnouncementView.aggregate([
      {
        $match: {
          business: business._id,
          viewedAt: { $gte: sevenDaysAgo, $lte: now }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$viewedAt'
            }
          },
          views: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const viewsByDay = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(sevenDaysAgo);
      date.setDate(sevenDaysAgo.getDate() + i);

      const key = date.toISOString().slice(0, 10);
      const record = dailyViews.find(item => item._id === key);

      viewsByDay.push({
        date: key,
        views: record ? record.views : 0
      });
    }

    return res.json({
      summary: {
        totalAnnouncements: announcements.length,
        publishedAnnouncements: publishedCount,
        totalViews
      },
      topAnnouncements: announcements.slice(0, 5),
      dailyViews: viewsByDay
    });
  } catch (error) {
    console.error('getAnnouncementStats:', error);
    return res.status(500).json({
      message: 'Impossible de charger les statistiques.'
    });
  }
}


module.exports = {
  getAnnouncementConfig,
  createAnnouncement,
  getMyAnnouncements,
  getMyAnnouncementById,
  getPublicAnnouncements,
  getSectorAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  viewPublicAnnouncement,
  getAnnouncementStats,
  getBusinessPublicAnnouncements,
};
