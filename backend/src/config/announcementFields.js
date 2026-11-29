const sectors = {
  'Agriculture et élevage': {
    types: ['Vente de produits', 'Recherche de fournisseurs', 'Achat de produits', 'Offre de partenariat', 'Recrutement'],
    fields: [
      { key: 'product', label: 'Produit concerné', type: 'text' },
      { key: 'quantity', label: 'Quantité disponible ou recherchée', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'availability', label: 'Disponibilité', type: 'text' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Agroalimentaire': {
    types: ['Vente de produits', 'Recherche de fournisseurs', 'Distribution', 'Partenariat', 'Recrutement'],
    fields: [
      { key: 'product', label: 'Produit alimentaire', type: 'text' },
      { key: 'quantity', label: 'Quantité', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'packaging', label: 'Conditionnement', type: 'text' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Commerce et distribution': {
    types: ['Vente de produits', 'Promotion commerciale', 'Recherche de distributeurs', 'Recherche de fournisseurs', 'Recrutement'],
    fields: [
      { key: 'product', label: 'Produit', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'discount', label: 'Réduction ou promotion', type: 'text' },
      { key: 'stock', label: 'Stock disponible', type: 'text' },
      { key: 'delivery', label: 'Livraison', type: 'text' }
    ]
  },

  'Bâtiment et travaux publics (BTP)': {
    types: ['Appel d’offres', 'Recherche de prestataires', 'Offre de chantier', 'Location de matériel', 'Recrutement'],
    fields: [
      { key: 'project', label: 'Nom du projet ou chantier', type: 'text' },
      { key: 'budget', label: 'Budget estimatif (FCFA)', type: 'number' },
      { key: 'materials', label: 'Matériaux ou équipements', type: 'text' },
      { key: 'deadline', label: 'Date limite', type: 'date' },
      { key: 'location', label: 'Lieu du chantier', type: 'text' }
    ]
  },

  'Transport et logistique': {
    types: ['Offre de transport', 'Recherche de transporteur', 'Location de véhicule', 'Livraison', 'Recrutement'],
    fields: [
      { key: 'vehicle', label: 'Type de véhicule', type: 'text' },
      { key: 'route', label: 'Trajet ou destination', type: 'text' },
      { key: 'capacity', label: 'Capacité', type: 'text' },
      { key: 'price', label: 'Tarif (FCFA)', type: 'number' },
      { key: 'availability', label: 'Disponibilité', type: 'text' }
    ]
  },

  'Informatique et technologies': {
    types: ['Offre de services', 'Recherche de prestataire', 'Vente de matériel', 'Projet informatique', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service ou produit', type: 'text' },
      { key: 'technology', label: 'Technologies concernées', type: 'text' },
      { key: 'skills', label: 'Compétences recherchées', type: 'text' },
      { key: 'price', label: 'Tarif ou budget (FCFA)', type: 'number' },
      { key: 'deadline', label: 'Date limite', type: 'date' }
    ]
  },

  'Télécommunications': {
    types: ['Offre de services', 'Vente de matériel', 'Partenariat', 'Recherche de prestataire', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service concerné', type: 'text' },
      { key: 'equipment', label: 'Équipement', type: 'text' },
      { key: 'coverage', label: 'Zone de couverture', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' }
    ]
  },

  'Santé et pharmacie': {
    types: ['Offre de services', 'Recherche de fournisseur', 'Vente de matériel', 'Partenariat', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service ou équipement', type: 'text' },
      { key: 'specialty', label: 'Spécialité', type: 'text' },
      { key: 'equipment', label: 'Matériel concerné', type: 'text' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Éducation et formation': {
    types: ['Offre de formation', 'Inscription', 'Recherche de formateur', 'Partenariat', 'Recrutement'],
    fields: [
      { key: 'course', label: 'Formation ou cours', type: 'text' },
      { key: 'level', label: 'Niveau requis', type: 'text' },
      { key: 'duration', label: 'Durée', type: 'text' },
      { key: 'price', label: 'Coût (FCFA)', type: 'number' },
      { key: 'startDate', label: 'Date de début', type: 'date' }
    ]
  },

  'Finance et assurance': {
    types: ['Offre de services', 'Partenariat', 'Recherche de prestataire', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service financier', type: 'text' },
      { key: 'target', label: 'Public concerné', type: 'text' },
      { key: 'conditions', label: 'Conditions', type: 'text' },
      { key: 'location', label: 'Lieu ou zone concernée', type: 'text' }
    ]
  },

  'Banque et microfinance': {
    types: ['Offre de services', 'Partenariat', 'Information commerciale', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service concerné', type: 'text' },
      { key: 'target', label: 'Public concerné', type: 'text' },
      { key: 'conditions', label: 'Conditions', type: 'text' },
      { key: 'location', label: 'Agence ou localité', type: 'text' }
    ]
  },

  'Hôtellerie et restauration': {
    types: ['Offre d’hébergement', 'Offre de restauration', 'Promotion', 'Recherche de fournisseur', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Prestation proposée', type: 'text' },
      { key: 'capacity', label: 'Capacité d’accueil', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'availability', label: 'Disponibilité', type: 'text' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Tourisme et loisirs': {
    types: ['Offre touristique', 'Excursion', 'Événement', 'Partenariat', 'Recrutement'],
    fields: [
      { key: 'activity', label: 'Activité proposée', type: 'text' },
      { key: 'destination', label: 'Destination', type: 'text' },
      { key: 'duration', label: 'Durée', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'date', label: 'Date', type: 'date' }
    ]
  },

  'Immobilier': {
    types: ['Vente immobilière', 'Location immobilière', 'Recherche de logement', 'Recherche d’acquéreur', 'Recrutement'],
    fields: [
      { key: 'propertyType', label: 'Type de bien', type: 'text' },
      { key: 'area', label: 'Superficie', type: 'text' },
      { key: 'price', label: 'Prix ou loyer (FCFA)', type: 'number' },
      { key: 'rooms', label: 'Nombre de pièces', type: 'number' },
      { key: 'location', label: 'Localisation', type: 'text' }
    ]
  },

  'Industrie et fabrication': {
    types: ['Vente de produits', 'Recherche de fournisseurs', 'Offre de partenariat', 'Sous-traitance', 'Recrutement'],
    fields: [
      { key: 'product', label: 'Produit fabriqué', type: 'text' },
      { key: 'quantity', label: 'Quantité', type: 'text' },
      { key: 'capacity', label: 'Capacité de production', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Beauté et bien-être': {
    types: ['Offre de services', 'Promotion', 'Vente de produits', 'Partenariat', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Prestation ou produit', type: 'text' },
      { key: 'price', label: 'Tarif (FCFA)', type: 'number' },
      { key: 'availability', label: 'Disponibilité', type: 'text' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Mode et habillement': {
    types: ['Vente de vêtements', 'Promotion', 'Recherche de fournisseur', 'Commande', 'Recrutement'],
    fields: [
      { key: 'product', label: 'Article', type: 'text' },
      { key: 'sizes', label: 'Tailles disponibles', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'stock', label: 'Stock', type: 'text' },
      { key: 'delivery', label: 'Livraison', type: 'text' }
    ]
  },

  'Services professionnels': {
    types: ['Offre de services', 'Recherche de prestataire', 'Appel à partenariat', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service concerné', type: 'text' },
      { key: 'expertise', label: 'Expertise requise', type: 'text' },
      { key: 'budget', label: 'Budget (FCFA)', type: 'number' },
      { key: 'deadline', label: 'Date limite', type: 'date' },
      { key: 'location', label: 'Lieu', type: 'text' }
    ]
  },

  'Artisanat': {
    types: ['Vente de créations', 'Commande personnalisée', 'Recherche de matériel', 'Partenariat', 'Recrutement'],
    fields: [
      { key: 'product', label: 'Création ou produit', type: 'text' },
      { key: 'material', label: 'Matériaux utilisés', type: 'text' },
      { key: 'price', label: 'Prix (FCFA)', type: 'number' },
      { key: 'delivery', label: 'Délai de réalisation', type: 'text' }
    ]
  },

  'Administration et services publics': {
    types: ['Avis de service', 'Appel à partenariat', 'Information', 'Recrutement'],
    fields: [
      { key: 'service', label: 'Service concerné', type: 'text' },
      { key: 'reference', label: 'Référence du document', type: 'text' },
      { key: 'deadline', label: 'Date limite', type: 'date' },
      { key: 'location', label: 'Lieu ou organisme', type: 'text' }
    ]
  },

  'Autre': {
    types: ['Offre de services', 'Vente de produits', 'Recherche de fournisseur', 'Partenariat', 'Recrutement', 'Autre'],
    fields: [
      { key: 'subject', label: 'Sujet concerné', type: 'text' },
      { key: 'price', label: 'Prix ou budget (FCFA)', type: 'number' },
      { key: 'location', label: 'Lieu', type: 'text' },
      { key: 'availability', label: 'Disponibilité', type: 'text' }
    ]
  }
};

const defaultSector = {
  types: ['Offre de services', 'Vente de produits', 'Recherche de fournisseur', 'Partenariat', 'Recrutement', 'Autre'],
  fields: [
    { key: 'subject', label: 'Sujet concerné', type: 'text' },
    { key: 'price', label: 'Prix ou budget (FCFA)', type: 'number' },
    { key: 'location', label: 'Lieu', type: 'text' }
  ]
};

function normalizeCategory(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function getSectorConfig(category) {
  const normalized = normalizeCategory(category);

  const match = Object.keys(sectors).find(
    key => normalizeCategory(key) === normalized
  );

  return match ? sectors[match] : defaultSector;
}

module.exports = {
  sectors,
  getSectorConfig
};