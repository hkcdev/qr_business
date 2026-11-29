const Business = require('../models/Business');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const {
  getBusinessLogoBucket
} = require('../config/gridfs');

const LOGO_DIRECTORY = path.join(
  __dirname,
  '../../uploads/logos'
);

// Supprimer un ancien logo
async function deleteOldLogo(business) {
  try {
    // Ancien logo enregistré dans GridFS
    if (business.logoFileId) {
      const bucket = getBusinessLogoBucket();

      await bucket.delete(business.logoFileId);

      return;
    }

    // Compatibilité avec les anciens logos enregistrés sur disque
    if (
      business.logoUrl &&
      business.logoUrl.startsWith('/uploads/logos/')
    ) {
      const filename = path.basename(business.logoUrl);
      const filePath = path.join(LOGO_DIRECTORY, filename);

      await fs.promises.unlink(filePath).catch((error) => {
        if (error.code !== 'ENOENT') {
          throw error;
        }
      });
    }
  } catch (error) {
    // Une erreur de suppression ne doit pas annuler le nouvel upload
    if (error.code !== 'ENOENT') {
      console.error('Erreur suppression ancien logo :', error);
    }
  }
}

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

// Enregistrer un logo dans GridFS
function saveLogoToGridFS(file) {
  return new Promise((resolve, reject) => {
    const bucket = getBusinessLogoBucket();

    const extension = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    }[file.mimetype];

    const filename =
      `logo-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;

    const uploadStream = bucket.openUploadStream(filename, {
      metadata: {
        contentType: file.mimetype,
        originalName: file.originalname
      }
    });

    uploadStream.on('error', reject);

    uploadStream.on('finish', () => {
      resolve({
        fileId: uploadStream.id,
        filename
      });
    });

    uploadStream.end(file.buffer);
  });
}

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

// IMPORTER LE LOGO DANS GRIDFS
exports.uploadLogo = async (req, res, next) => {
  let newFileId = null;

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
      return res.status(404).json({
        message: 'Créez d’abord votre fiche entreprise.'
      });
    }

    // Enregistrement du nouveau logo dans GridFS
    const uploadedFile = await saveLogoToGridFS(req.file);

    newFileId = uploadedFile.fileId;

    const oldBusiness = {
      logoUrl: business.logoUrl,
      logoFileId: business.logoFileId
    };

    // Nouvelle adresse publique
    business.logoFileId = uploadedFile.fileId;
    business.logoUrl = `/api/businesses/logo/${uploadedFile.fileId}`;

    try {
      await business.save();
    } catch (saveError) {
      // Nettoyage du nouveau fichier si la sauvegarde échoue
      await getBusinessLogoBucket()
        .delete(newFileId)
        .catch(() => {});

      throw saveError;
    }

    // Supprimer l'ancien logo après sauvegarde réussie
    await deleteOldLogo(oldBusiness);

    return res.json({
      message: 'Logo importé avec succès.',
      logoUrl: business.logoUrl,
      business
    });

  } catch (error) {
    next(error);
  }
};

// RÉCUPÉRER UN LOGO DEPUIS GRIDFS
exports.getLogo = async (req, res, next) => {
  try {
    const { fileId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).json({
        message: 'Identifiant du logo invalide.'
      });
    }

    const bucket = getBusinessLogoBucket();

    const objectId = new mongoose.Types.ObjectId(fileId);

    const files = await bucket
      .find({ _id: objectId })
      .limit(1)
      .toArray();

    if (!files.length) {
      return res.status(404).json({
        message: 'Logo introuvable.'
      });
    }

    const file = files[0];

    const contentType = file.metadata?.contentType;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(contentType)) {
      return res.status(415).json({
        message: 'Format de logo non pris en charge.'
      });
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');

    const downloadStream = bucket.openDownloadStream(objectId);

    downloadStream.on('error', (error) => {
      if (!res.headersSent) {
        next(error);
      } else {
        res.destroy(error);
      }
    });

    downloadStream.pipe(res);

  } catch (error) {
    next(error);
  }
};

// PUBLIER MA POSITION GPS
exports.updateLocation = async (req, res, next) => {
  try {
    const {
      latitude,
      longitude,
      mode = 'live'
    } = req.body;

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