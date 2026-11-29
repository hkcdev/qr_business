const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const {
  getAnnouncementConfig,
  createAnnouncement,
  getMyAnnouncements,
  getMyAnnouncementById,
  getPublicAnnouncements,
  getSectorAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  getAnnouncementStats,
  viewPublicAnnouncement,
  getBusinessPublicAnnouncements
} = require('../controllers/announcementController');

const {
  addAnnouncementAttachments,
  removeAnnouncementAttachment,
  downloadPublicAnnouncementAttachment,
  downloadProtectedAnnouncementAttachment
} = require('../controllers/announcementAttachmentController');

// Gestion des erreurs d'envoi Multer.
function uploadAttachments(req, res, next) {
  upload.array('attachments', 5)(req, res, (error) => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          message: 'Chaque fichier doit peser au maximum 10 Mo.'
        });
      }

      if (error.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
          message: 'Vous ne pouvez pas envoyer plus de 5 fichiers à la fois.'
        });
      }

      return res.status(400).json({
        message: error.message || 'Erreur lors de l’envoi des fichiers.'
      });
    }

    next();
  });
}

// Annonces publiques.
router.get('/public', getPublicAnnouncements);

router.get(
  '/public/business/:slug',
  getBusinessPublicAnnouncements
);

// Téléchargement d'un fichier d'une annonce publique.
// Cette route ne nécessite pas de connexion.
router.get(
  '/public/:announcementId/attachments/:fileId',
  downloadPublicAnnouncementAttachment
);

// Consultation d'une annonce publique.
router.get('/public/:id', viewPublicAnnouncement);

// Configuration et annonces de l'entreprise connectée.
router.get('/config', protect, getAnnouncementConfig);
router.get('/mine', protect, getMyAnnouncements);
router.get('/mine/:id', protect, getMyAnnouncementById);
router.get('/stats/mine', protect, getAnnouncementStats);

// Annonces sectorielles.
router.get('/sector', protect, getSectorAnnouncements);

// Créer une annonce.
router.post('/', protect, createAnnouncement);

// Modifier une annonce.
router.put('/:id', protect, updateAnnouncement);

// Ajouter des pièces jointes à une annonce existante.
router.post(
  '/:id/attachments',
  protect,
  uploadAttachments,
  addAnnouncementAttachments
);

// Supprimer une pièce jointe.
router.delete(
  '/:id/attachments/:fileId',
  protect,
  removeAnnouncementAttachment
);

// Télécharger une pièce jointe avec vérification des droits.
router.get(
  '/:announcementId/attachments/:fileId',
  protect,
  downloadProtectedAnnouncementAttachment
);

// Supprimer une annonce.
router.delete('/:id', protect, deleteAnnouncement);

module.exports = router;