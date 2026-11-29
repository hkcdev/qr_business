
const MIME_SIGNATURES = {
  'application/pdf': (buffer) => {
    return buffer.subarray(0, 5).toString() === '%PDF-';
  },

  'image/jpeg': (buffer) => {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  },

  'image/png': (buffer) => {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    );
  },

  'image/webp': (buffer) => {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString() === 'RIFF' &&
      buffer.subarray(8, 12).toString() === 'WEBP'
    );
  }
};

function validateFileSignature(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    return {
      valid: false,
      message: 'Fichier invalide.'
    };
  }

  const validator = MIME_SIGNATURES[file.mimetype];

  if (!validator) {
    return {
      valid: false,
      message: 'Format de fichier non autorisé.'
    };
  }

  if (!validator(file.buffer)) {
    return {
      valid: false,
      message: 'Le contenu réel du fichier ne correspond pas à son format déclaré.'
    };
  }

  return { valid: true };
}

module.exports = {
  validateFileSignature
};