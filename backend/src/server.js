
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
const { initializeGridFS } = require('./config/gridfs');

const app = express();

// Dossier de stockage des fichiers
const UPLOADS_DIR = path.join(__dirname, '../uploads');

// Création automatique du dossier s'il n'existe pas
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Sécurité HTTP
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Autorisation des requêtes
app.use(cors({
  origin: (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean),
  credentials: false
}));

app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// Accès public aux images importées
app.use('/uploads', express.static(UPLOADS_DIR));

// Limitation des requêtes API
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}));

// Vérification du serveur
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'QR BUSINESS API'
  });
});

// Routes
app.use('/b', require('./routes/publicPageRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/businesses', require('./routes/businessRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Route introuvable
app.use((req, res) => {
  res.status(404).json({
    message: 'Route introuvable.'
  });
});

// Gestion des erreurs
app.use((error, _req, res, _next) => {
  console.error(error);

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'Cette donnée existe déjà.'
    });
  }

  res.status(error.status || 500).json({
    message: process.env.NODE_ENV === 'production'
      ? 'Une erreur est survenue.'
      : error.message
  });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    initializeGridFS();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`API QR BUSINESS démarrée sur le port ${PORT}`);
      console.log('Stockage des annonces : MongoDB GridFS');
    });
  })
  .catch(error => {
    console.error('Échec connexion MongoDB:', error);
    process.exit(1);
  });
