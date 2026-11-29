
require('dotenv').config();

const { sendEmail } = require('../utils/email');

async function testEmail() {
  try {
    const destination = process.argv[2];

    if (!destination) {
      throw new Error('Indique une adresse e-mail destinataire.');
    }

    await sendEmail({
      to: destination,
      subject: 'Test Gmail - QR BUSINESS',
      text: 'Félicitations ! Le service Gmail de QR BUSINESS fonctionne.',
      html: '<h2>QR BUSINESS</h2><p>Le service Gmail fonctionne correctement.</p>'
    });

    console.log('E-mail envoyé avec succès !');
  } catch (error) {
    console.error('Échec de l’envoi :', error.message);
    process.exitCode = 1;
  }
}

testEmail();
