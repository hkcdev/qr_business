
const mongoose = require('mongoose');
const User = require('../models/User');
const Business = require('../models/Business');

// Statistiques générales
exports.overview = async (_req, res, next) => {
  try {
    const [
      users,
      businesses,
      scans,
      activeBusinesses,
      activeUsers
    ] = await Promise.all([
      User.countDocuments({ role: 'business' }),
      Business.countDocuments(),
      Business.aggregate([
        { $group: { _id: null, total: { $sum: '$scans' } } }
      ]),
      Business.countDocuments({
        isActive: true,
        isPublished: true
      }),
      User.countDocuments({
        role: 'business',
        isActive: true
      })
    ]);

    res.json({
      users,
      businesses,
      totalScans: scans[0]?.total || 0,
      activeBusinesses,
      activeUsers
    });
  } catch (error) {
    next(error);
  }
};

// Liste des entreprises
exports.listBusinesses = async (_req, res, next) => {
  try {
    const businesses = await Business.find()
      .populate('owner', 'name email isActive')
      .sort({ createdAt: -1 })
      .limit(500);

    res.json(businesses);
  } catch (error) {
    next(error);
  }
};

// Activer ou désactiver une entreprise
exports.setBusinessStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide.' });
    }

    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        message: 'isActive doit être un booléen.'
      });
    }

    const business = await Business.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true, runValidators: true }
    );

    if (!business) {
      return res.status(404).json({
        message: 'Entreprise introuvable.'
      });
    }

    res.json({
      message: 'Statut de l’entreprise mis à jour.',
      business
    });
  } catch (error) {
    next(error);
  }
};

// Supprimer une fiche entreprise sans supprimer son propriétaire
exports.deleteBusiness = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide.' });
    }

    const business = await Business.findByIdAndDelete(req.params.id);

    if (!business) {
      return res.status(404).json({
        message: 'Entreprise introuvable.'
      });
    }

    res.json({
      message: 'Fiche entreprise supprimée.'
    });
  } catch (error) {
    next(error);
  }
};

// Liste des utilisateurs professionnels
exports.listUsers = async (_req, res, next) => {
  try {
    const users = await User.find({ role: 'business' })
      .select('name email role isActive createdAt')
      .sort({ createdAt: -1 })
      .limit(500);

    res.json(users);
  } catch (error) {
    next(error);
  }
};

// Activer ou désactiver un compte professionnel
exports.setUserStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide.' });
    }

    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        message: 'isActive doit être un booléen.'
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: 'business'
      },
      { isActive },
      { new: true, runValidators: true }
    ).select('name email role isActive createdAt');

    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur professionnel introuvable.'
      });
    }

    res.json({
      message: 'Statut du compte mis à jour.',
      user
    });
  } catch (error) {
    next(error);
  }
};
