const mongoose = require('mongoose');

const Announcement = require('../models/Announcement');
const Business = require('../models/Business');

const { getGridFSBucket } = require('../config/gridfs');
const { validateFileSignature } = require('../utils/fileValidation');

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
];

// Vérifier un identifiant MongoDB.
function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Nettoyer le nom du fichier.
function sanitizeFileName(name) {
  const cleaned = String(name || 'fichier')
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 255);

  return cleaned || 'fichier';
}

// Vérifier si une annonce est expirée.
function isExpired(announcement) {
  return Boolean(
    announcement.expiresAt &&
    new Date(announcement.expiresAt) <= new Date()
  );
}

// Supprimer un fichier GridFS.
// Si le fichier n'existe déjà plus, on considère qu'il est supprimé.
async function deleteGridFSFile(fileId) {
  try {
    const bucket = getGridFSBucket();

    await bucket.delete(
      new mongoose.Types.ObjectId(fileId)
    );
  } catch (error) {
    if (
      error.code === 26 ||
      error.codeName === 'NamespaceNotFound' ||
      error.name === 'FileNotFound'
    ) {
      return;
    }

    throw error;
  }
}

// Supprimer tous les fichiers associés à une annonce.
async function deleteAnnouncementFiles(announcement) {
  if (!announcement || !announcement.attachments) {
    return;
  }

  for (const attachment of announcement.attachments) {
    await deleteGridFSFile(attachment.gridFsId);
  }
}

// Enregistrer un fichier dans GridFS.
function uploadBufferToGridFS(file, announcement) {
  return new Promise((resolve, reject) => {
    const bucket = getGridFSBucket();

    const filename = sanitizeFileName(file.originalname);

    const uploadStream = bucket.openUploadStream(filename, {
      contentType: file.mimetype,
      metadata: {
        announcementId: announcement._id,
        ownerId: announcement.owner,
        category: announcement.category,
        visibility: announcement.visibility
      }
    });

    uploadStream.once('error', async (error) => {
      try {
        if (uploadStream.id) {
          await deleteGridFSFile(uploadStream.id);
        }
      } catch (cleanupError) {
        console.error(
          'Erreur de nettoyage GridFS :',
          cleanupError
        );
      }

      reject(error);
    });

    uploadStream.once('finish', () => {
      resolve({
        gridFsId: uploadStream.id,
        originalName: filename,
        mimeType: file.mimetype,
        size: file.size
      });
    });

    uploadStream.end(file.buffer);
  });
}

// Ajouter des pièces jointes à une annonce.
async function addAnnouncementAttachments(req, res) {
  const uploadedIds = [];

  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: 'Identifiant de l’annonce invalide.'
      });
    }

    const files = req.files || [];

    if (files.length === 0) {
      return res.status(400).json({
        message: 'Sélectionnez au moins un fichier.'
      });
    }

    const announcement = await Announcement.findOne({
      _id: id,
      owner: req.user._id
    });

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce introuvable ou accès refusé.'
      });
    }

    const currentCount = announcement.attachments.length;

    if (currentCount + files.length > MAX_FILES) {
      return res.status(400).json({
        message: `Une annonce ne peut pas contenir plus de ${MAX_FILES} fichiers.`
      });
    }

    // Vérifier tous les fichiers avant de commencer leur enregistrement.
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        return res.status(413).json({
          message: 'Chaque fichier doit peser au maximum 10 Mo.'
        });
      }

      if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return res.status(400).json({
          message: 'Format non autorisé. Utilisez PDF, JPG, PNG ou WEBP.'
        });
      }

      const validation = validateFileSignature(file);

      if (!validation.valid) {
        return res.status(400).json({
          message: validation.message
        });
      }
    }

    const newAttachments = [];

    // Enregistrement séquentiel dans GridFS.
    for (const file of files) {
      const savedFile = await uploadBufferToGridFS(
        file,
        announcement
      );

      uploadedIds.push(savedFile.gridFsId);
      newAttachments.push(savedFile);
    }

    announcement.attachments.push(...newAttachments);

    await announcement.save();

    return res.status(201).json({
      message: 'Pièces jointes ajoutées avec succès.',
      attachments: announcement.attachments
    });

  } catch (error) {
    // En cas d'échec, supprimer les fichiers nouvellement enregistrés.
    for (const fileId of uploadedIds) {
      try {
        await deleteGridFSFile(fileId);
      } catch (cleanupError) {
        console.error(
          'Erreur lors du nettoyage d’un fichier :',
          cleanupError
        );
      }
    }

    console.error(
      'Erreur ajout pièces jointes :',
      error
    );

    return res.status(500).json({
      message: 'Impossible d’ajouter les pièces jointes.'
    });
  }
}

// Supprimer une pièce jointe d'une annonce.
async function removeAnnouncementAttachment(req, res) {
  try {
    const { id, fileId } = req.params;

    if (!isValidId(id) || !isValidId(fileId)) {
      return res.status(400).json({
        message: 'Identifiant invalide.'
      });
    }

    const announcement = await Announcement.findOne({
      _id: id,
      owner: req.user._id
    });

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce introuvable ou accès refusé.'
      });
    }

    const attachmentIndex = announcement.attachments.findIndex(
      (attachment) =>
        attachment.gridFsId.toString() === fileId
    );

    if (attachmentIndex === -1) {
      return res.status(404).json({
        message: 'Pièce jointe introuvable.'
      });
    }

    // Supprimer le fichier de GridFS.
    await deleteGridFSFile(fileId);

    // Supprimer sa référence dans l'annonce.
    announcement.attachments.splice(attachmentIndex, 1);

    await announcement.save();

    return res.json({
      message: 'Pièce jointe supprimée avec succès.',
      attachments: announcement.attachments
    });

  } catch (error) {
    console.error(
      'Erreur suppression pièce jointe :',
      error
    );

    return res.status(500).json({
      message: 'Impossible de supprimer cette pièce jointe.'
    });
  }
}

// Récupérer une pièce jointe appartenant à une annonce publique.
async function downloadPublicAnnouncementAttachment(req, res) {
  try {
    const { announcementId, fileId } = req.params;

    if (!isValidId(announcementId) || !isValidId(fileId)) {
      return res.status(400).json({
        message: 'Identifiant invalide.'
      });
    }

    const announcement = await Announcement.findOne({
      _id: announcementId,
      visibility: 'public',
      status: 'published',
      $or: [
        { expiresAt: null },
        { expiresAt: { $exists: false } },
        { expiresAt: { $gt: new Date() } }
      ]
    });

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce publique introuvable.'
      });
    }

    const attachment = announcement.attachments.find(
      (item) => item.gridFsId.toString() === fileId
    );

    if (!attachment) {
      return res.status(404).json({
        message: 'Pièce jointe introuvable.'
      });
    }

    return streamAttachment(res, attachment);

  } catch (error) {
    console.error(
      'Erreur téléchargement public :',
      error
    );

    return res.status(500).json({
      message: 'Impossible de récupérer ce fichier.'
    });
  }
}

// Récupérer une pièce jointe avec contrôle d'accès.
async function downloadProtectedAnnouncementAttachment(req, res) {
  try {
    const { announcementId, fileId } = req.params;

    if (!isValidId(announcementId) || !isValidId(fileId)) {
      return res.status(400).json({
        message: 'Identifiant invalide.'
      });
    }

    const announcement = await Announcement.findById(
      announcementId
    );

    if (!announcement) {
      return res.status(404).json({
        message: 'Annonce introuvable.'
      });
    }

    const isOwner =
      announcement.owner.toString() === req.user._id.toString();

    let hasAccess = isOwner;

    // Un autre utilisateur peut consulter une annonce sectorielle
    // uniquement si son entreprise appartient au même secteur.
    if (!hasAccess && announcement.visibility === 'sector') {
      const business = await Business.findOne({
        owner: req.user._id,
        isActive: true
      }).select('category');

      hasAccess = Boolean(
        business &&
        business.category === announcement.category &&
        announcement.status === 'published' &&
        !isExpired(announcement)
      );
    }

    if (!hasAccess) {
      return res.status(403).json({
        message: 'Vous n’êtes pas autorisé à consulter ce fichier.'
      });
    }

    const attachment = announcement.attachments.find(
      (item) => item.gridFsId.toString() === fileId
    );

    if (!attachment) {
      return res.status(404).json({
        message: 'Pièce jointe introuvable.'
      });
    }

    return streamAttachment(res, attachment);

  } catch (error) {
    console.error(
      'Erreur téléchargement protégé :',
      error
    );

    return res.status(500).json({
      message: 'Impossible de récupérer ce fichier.'
    });
  }
}

// Envoyer le fichier au navigateur ou à l'application.
function streamAttachment(res, attachment) {
  const bucket = getGridFSBucket();

  const filename = sanitizeFileName(
    attachment.originalName
  );

  const disposition =
    reqDownloadMode(res) ? 'attachment' : 'inline';

  res.setHeader('Content-Type', attachment.mimeType);
  res.setHeader('Content-Length', attachment.size);
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  const downloadStream = bucket.openDownloadStream(
    attachment.gridFsId
  );

  downloadStream.on('error', (error) => {
    console.error('Erreur lecture GridFS :', error);

    if (!res.headersSent) {
      res.status(404).json({
        message: 'Fichier introuvable dans le stockage.'
      });
    } else {
      res.destroy(error);
    }
  });

  downloadStream.pipe(res);
}

// Le téléchargement forcé est demandé avec ?download=1.
// Cette fonction est remplacée par une lecture du paramètre dans la réponse.
function reqDownloadMode(res) {
  return res.req?.query?.download === '1';
}

module.exports = {
  addAnnouncementAttachments,
  removeAnnouncementAttachment,
  downloadPublicAnnouncementAttachment,
  downloadProtectedAnnouncementAttachment,
  deleteAnnouncementFiles
};