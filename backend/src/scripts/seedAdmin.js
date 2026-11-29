
require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = String(process.env.ADMIN_EMAIL || '')
      .toLowerCase()
      .trim();

    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password || password.length < 12) {
      throw new Error(
        'Définis ADMIN_EMAIL et un ADMIN_PASSWORD de 12 caractères minimum dans .env.'
      );
    }

    let admin = await User.findOne({ email });

    if (admin) {
      admin.role = 'admin';
      admin.password = password;
      admin.isActive = true;
      admin.isEmailVerified = true;

      await admin.save();

      console.log('Compte administrateur mis à jour.');
    } else {
      await User.create({
        name: 'Administrateur QR BUSINESS',
        email,
        password,
        role: 'admin',
        isActive: true,
        isEmailVerified: true
      });

      console.log('Compte administrateur créé.');
    }
  } catch (error) {
    console.error('Erreur seedAdmin :', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
