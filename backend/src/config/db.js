const mongoose = require('mongoose');

async function connectDB() {
  const connection = await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB connecté : ${connection.connection.host}`);
}

module.exports = connectDB;
