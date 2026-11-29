const Business = require('../models/Business');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const LOGO_DIRECTORY = path.join(__dirname, '../../uploads/logos');

const deleteOldLogo = (logoUrl) => {
  if (!logoUrl || !logoUrl.startsWith('/uploads/logos/')) return;

  const filename = path.basename(logoUrl);
  const filePath = path.join(LOGO_DIRECTORY, filename);

  fs.unlink(filePath, (error) => {
    if (error && error.code !== 'ENOENT') {
      console.error('Erreur suppression ancien logo :', error);
    }
  });
};

// Génération d'un slug unique
const generateSlug = (name) => {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);

  const suffix = crypto.randomBytes(4).toString('hex');

  return `${base || 'entreprise'}-${suffix}`;
};

// CRÉER UNE PREMIÈRE FICHE ENTREPRISE
exports.createBusiness = async (req, res, next) => {
  try {
    const existingBusiness = await Business.findOne({
      owner: req.user._id
    });

    if (existingBusiness) {
      return res.status(409).json({
        message: 'Vous possédez déjà une fiche entreprise.'
      });
    }

    const allowedFields = [
      'name',
      'slogan',
      'email',
      'phone',
      'address',
      'category'
    ];

    const data = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        data[field] = String(req.body[field]).trim();
      }
    }

    if (!data.name || data.name.length < 2) {
      return res.status(400).json({
        message: 'Le nom de l’entreprise doit contenir au moins 2 caractères.'
      });
    }

    const business = await Business.create({
      ...data,
      owner: req.user._id,
      slug: generateSlug(data.name)
    });

    return res.status(201).json({
      message: 'Votre fiche entreprise a été créée avec succès.',
      business
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Une fiche entreprise existe déjà pour ce compte ou ce lien est déjà utilisé.'
      });
    }

    next(error);
  }
};

// RÉCUPÉRER MA FICHE ENTREPRISE
exports.getMine = async (req, res, next) => {
  try {
    const business = await Business.findOne({
      owner: req.user._id
    });

    if (!business) {
      return res.status(404).json({
        message: 'Fiche entreprise introuvable.'
      });
    }

    res.json(business);
  } catch (error) {
    next(error);
  }
};

// MODIFIER MA FICHE ENTREPRISE
exports.updateMine = async (req, res, next) => {
  try {
    const allowed = [
      'name',
      'slogan',
      'email',
      'phone',
      'address',
      'category'
    ];

    const update = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        update[key] = String(req.body[key]).trim();
      }
    }

    if (update.name !== undefined && update.name.length < 2) {
      return res.status(400).json({
        message: 'Le nom doit contenir au moins 2 caractères.'
      });
    }

    const business = await Business.findOneAndUpdate(
      { owner: req.user._id },
      { $set: update },
      { new: true, runValidators: true }
    );

    if (!business) {
      return res.status(404).json({
        message: 'Fiche entreprise introuvable.'
      });
    }

    res.json({
      message: 'Fiche entreprise mise à jour.',
      business
    });

  } catch (error) {
    next(error);
  }
};

// IMPORTER LE LOGO
exports.uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'Veuillez sélectionner un logo.'
      });
    }

    const business = await Business.findOne({
      owner: req.user._id
    });

    if (!business) {
      fs.unlink(req.file.path, () => {});

      return res.status(404).json({
        message: 'Créez d’abord votre fiche entreprise.'
      });
    }

    const oldLogo = business.logoUrl;

    business.logoUrl = `/uploads/logos/${req.file.filename}`;

    await business.save();

    deleteOldLogo(oldLogo);

    res.json({
      message: 'Logo importé avec succès.',
      logoUrl: business.logoUrl,
      business
    });

  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    next(error);
  }
};

// PUBLIER MA POSITION GPS
exports.updateLocation = async (req, res, next) => {
  try {
    const { latitude, longitude, mode = 'live' } = req.body;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: 'Coordonnées GPS invalides.'
      });
    }

    const business = await Business.findOneAndUpdate(
      { owner: req.user._id },
      {
        $set: {
          'location.latitude': latitude,
          'location.longitude': longitude,
          'location.mode': mode === 'fixed' ? 'fixed' : 'live',
          'location.updatedAt': new Date()
        }
      },
      { new: true }
    );

    if (!business) {
      return res.status(404).json({
        message: 'Fiche entreprise introuvable.'
      });
    }

    res.json(business);

  } catch (error) {
    next(error);
  }
};

// AFFICHER UNE FICHE PUBLIQUE
exports.getPublic = async (req, res, next) => {
  try {
    const business = await Business.findOne({
      slug: req.params.slug,
      isPublished: true,
      isActive: true
    }).select(
      'name slogan logoUrl email phone address category slug location scans createdAt'
    );

    if (!business) {
      return res.status(404).json({
        message: 'Cette fiche entreprise est introuvable ou indisponible.'
      });
    }

    res.json(business);

  } catch (error) {
    next(error);
  }
};

// ENREGISTRER UN SCAN
exports.registerScan = async (req, res, next) => {
  try {
    const business = await Business.findOneAndUpdate(
      {
        slug: req.params.slug,
        isPublished: true,
        isActive: true
      },
      { $inc: { scans: 1 } },
      { new: true }
    ).select('name slug scans');

    if (!business) {
      return res.status(404).json({
        message: 'Fiche introuvable.'
      });
    }

    res.json({
      message: 'Scan enregistré.',
      scans: business.scans
    });

  } catch (error) {
    next(error);
  }
};