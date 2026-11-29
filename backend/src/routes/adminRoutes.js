
const router = require('express').Router();
const controller = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

// Toutes les routes sont réservées aux administrateurs
router.use(protect, adminOnly);

// Tableau de bord
router.get('/overview', controller.overview);

// Entreprises
router.get('/businesses', controller.listBusinesses);
router.patch('/businesses/:id/status', controller.setBusinessStatus);
router.delete('/businesses/:id', controller.deleteBusiness);

// Utilisateurs
router.get('/users', controller.listUsers);
router.patch('/users/:id/status', controller.setUserStatus);

module.exports = router;
