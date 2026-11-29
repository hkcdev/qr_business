
require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const result = await User.updateMany(
      { isEmailVerified: { $exists: false } },
      { $set: { isEmailVerified: true } }
    );

    console.log('Migration terminée.');
    console.log(`Anciens comptes mis à jour : ${result.modifiedCount}`);
  } catch (error) {
    console.error('Erreur de migration :', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
