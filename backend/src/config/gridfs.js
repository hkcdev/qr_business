
const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let bucket = null;

function initializeGridFS() {
  const connection = mongoose.connection;

  if (connection.readyState !== 1) {
    throw new Error('MongoDB doit être connecté avant initialisation de GridFS.');
  }

  bucket = new GridFSBucket(connection.db, {
    bucketName: 'announcementFiles'
  });

  console.log('MongoDB GridFS initialisé avec succès.');

  return bucket;
}

function getGridFSBucket() {
  if (!bucket) {
    throw new Error('GridFS n’a pas encore été initialisé.');
  }

  return bucket;
}

module.exports = {
  initializeGridFS,
  getGridFSBucket
};
