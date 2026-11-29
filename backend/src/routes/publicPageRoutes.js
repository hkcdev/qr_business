const router = require('express').Router();
const Business = require('../models/Business');

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

router.get('/:slug', async (req, res, next) => {
  try {
    const business = await Business.findOne({
      slug: req.params.slug,
      isPublished: true,
      isActive: true
    }).select('name slogan logoUrl email phone address category location');

    if (!business) {
      return res.status(404).send('<h1>Fiche entreprise indisponible</h1>');
    }

    const name = escapeHtml(business.name);
    const slogan = escapeHtml(business.slogan);
    const category = escapeHtml(business.category);
    const address = escapeHtml(business.address);
    const logo = String(business.logoUrl || '').startsWith('https://') ? escapeHtml(business.logoUrl) : '';
    const email = escapeHtml(business.email);
    const phone = escapeHtml(business.phone);
    const hasCoords = Number.isFinite(business.location?.latitude) && Number.isFinite(business.location?.longitude);
    const mapUrl = hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${business.location.latitude},${business.location.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address || business.name)}`;

    res.type('html').send(`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#14213d"><title>${name} — QR BUSINESS</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6fa;color:#17243d;font-family:Arial,sans-serif;padding:28px 16px}
main{max-width:520px;margin:30px auto;background:#fff;border:1px solid #e7ebf2;border-radius:24px;padding:30px;box-shadow:0 18px 55px #15284b12;text-align:center}
.logo{width:100px;height:100px;object-fit:contain;border-radius:22px;margin-bottom:18px}
.initial{width:88px;height:88px;display:grid;place-items:center;margin:0 auto 18px;border-radius:24px;background:#eaf0ff;color:#3157d5;font-size:34px;font-weight:800}
.brand{font-size:11px;letter-spacing:2px;color:#3157d5;font-weight:800}
h1{font-size:27px;margin:14px 0 8px}p{color:#778399;line-height:1.6}.category{color:#3157d5;font-weight:700;font-size:13px}
.actions{display:grid;gap:10px;margin-top:25px}.btn{display:block;text-decoration:none;padding:15px;border-radius:13px;background:#3157d5;color:#fff;font-weight:700}.btn.alt{background:#eaf0ff;color:#3157d5}
.address{margin-top:24px;padding:16px;background:#f7f9fc;border-radius:14px;text-align:left;font-size:14px}
small{display:block;color:#9aa4b5;margin-top:26px}
</style></head><body><main>
<div class="brand">QR BUSINESS</div>
${logo ? `<img class="logo" src="${logo}" alt="Logo ${name}">` : `<div class="initial">${name.charAt(0).toUpperCase()}</div>`}
<h1>${name}</h1><p>${slogan}</p><div class="category">${category}</div>
<div class="actions">
${phone ? `<a class="btn" href="tel:${phone}">Appeler l'entreprise</a>` : ''}
${email ? `<a class="btn alt" href="mailto:${email}">Envoyer un e-mail</a>` : ''}
<a class="btn alt" href="${mapUrl}" target="_blank" rel="noopener">Voir la localisation / itinéraire</a>
</div>
<div class="address"><strong>Adresse</strong><p>${address || 'Adresse non renseignée'}</p>
${hasCoords && business.location.updatedAt ? `<p>Position publiée le ${new Date(business.location.updatedAt).toLocaleString('fr-FR')}</p>` : ''}
</div><small>Fiche professionnelle publiée avec QR BUSINESS</small>
</main></body></html>`);
  } catch (error) { next(error); }
});

module.exports = router;
