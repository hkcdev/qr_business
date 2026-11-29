const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let announcementBucket = null;
let businessLogoBucket = null;

function initializeGridFS() {
  const connection = mongoose.connection;

  if (connection.readyState !== 1) {
    throw new Error('MongoDB doit être connecté avant initialisation de GridFS.');
  }

  announcementBucket = new GridFSBucket(connection.db, {
    bucketName: 'announcementFiles'
  });

  businessLogoBucket = new GridFSBucket(connection.db, {
    bucketName: 'businessLogos'
  });

  console.log('MongoDB GridFS initialisé avec succès.');
  console.log('Stockage des logos initialisé avec succès.');

  return announcementBucket;
}

function getGridFSBucket() {
  if (!announcementBucket) {
    throw new Error('GridFS des annonces n’a pas encore été initialisé.');
  }

  return announcementBucket;
}

function getBusinessLogoBucket() {
  if (!businessLogoBucket) {
    throw new Error('GridFS des logos n’a pas encore été initialisé.');
  }

  return businessLogoBucket;
}

module.exports = {
  initializeGridFS,
  getGridFSBucket,
  getBusinessLogoBucket
};