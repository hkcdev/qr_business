
const nodemailer = require('nodemailer');

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_APP_PASSWORD = process.env.EMAIL_APP_PASSWORD;

// Connexion au serveur Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_APP_PASSWORD
  }
});

// Protection des données insérées dans le HTML
function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

// Fonction générale d'envoi
async function sendEmail({ to, subject, text, html }) {
  if (!EMAIL_USER || !EMAIL_APP_PASSWORD) {
    throw new Error('Configuration Gmail manquante dans le fichier .env.');
  }

  return transporter.sendMail({
    from: `"QR BUSINESS" <${EMAIL_USER}>`,
    to,
    subject,
    text,
    html
  });
}

// E-mail de vérification d'inscription
async function sendVerificationCode(email, name, code) {
  const safeName = escapeHtml(name);
  const safeCode = escapeHtml(code);

  return sendEmail({
    to: email,
    subject: 'Vérification de votre compte QR BUSINESS',
    text: `Bonjour ${name}, votre code de vérification QR BUSINESS est : ${code}. Il est valable pendant 10 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:550px;margin:auto;padding:25px;color:#263248">
        <h2 style="color:#14213D">Bienvenue sur QR BUSINESS</h2>
        <p>Bonjour ${safeName},</p>
        <p>Pour vérifier votre adresse e-mail, utilisez le code suivant :</p>
        <div style="background:#eef2f8;padding:22px;text-align:center;border-radius:10px;font-size:30px;font-weight:bold;letter-spacing:8px;color:#3157A4">
          ${safeCode}
        </div>
        <p>Ce code est valable pendant <strong>10 minutes</strong>.</p>
        <p>Si vous n'êtes pas à l'origine de cette inscription, ignorez ce message.</p>
        <hr/>
        <p style="font-size:12px;color:#777">QR BUSINESS — Gestion professionnelle</p>
      </div>
    `
  });
}

// E-mail de récupération du mot de passe
async function sendPasswordResetCode(email, name, code) {
  const safeName = escapeHtml(name);
  const safeCode = escapeHtml(code);

  return sendEmail({
    to: email,
    subject: 'Récupération de votre mot de passe QR BUSINESS',
    text: `Bonjour ${name}, votre code de récupération est : ${code}. Il est valable pendant 10 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:550px;margin:auto;padding:25px;color:#263248">
        <h2 style="color:#14213D">Réinitialisation du mot de passe</h2>
        <p>Bonjour ${safeName},</p>
        <p>Vous avez demandé la récupération de votre mot de passe QR BUSINESS.</p>
        <p>Utilisez ce code :</p>
        <div style="background:#eef2f8;padding:22px;text-align:center;border-radius:10px;font-size:30px;font-weight:bold;letter-spacing:8px;color:#3157A4">
          ${safeCode}
        </div>
        <p>Ce code est valable pendant <strong>10 minutes</strong>.</p>
        <p>Si vous n'avez pas effectué cette demande, ignorez ce message.</p>
        <hr/>
        <p style="font-size:12px;color:#777">QR BUSINESS — Gestion professionnelle</p>
      </div>
    `
  });
}

module.exports = {
  sendEmail,
  sendVerificationCode,
  sendPasswordResetCode
};
