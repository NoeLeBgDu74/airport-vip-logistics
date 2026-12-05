// Catalogue des contrats. `playable` = entièrement implémenté dans cette version.
export const MISSIONS = [
  {
    id: 'M001', title: 'Récupération VIP — Villa Azur', playable: true,
    brief: 'Un collectionneur expédie sa supercar à l’étranger. Récupérez-la à la Villa Azur, ramenez-la à l’aéroport, inspectez-la puis chargez-la et arrimez-la dans l’avion cargo.',
    vehicle: 'supercar', from: 'Villa Azur', to: 'Avion cargo — poste 1', reward: 14500, difficulty: 1, timeLimit: 420,
    criteria: ['État du véhicule', 'Respect des délais', 'Qualité du transport', 'Professionnalisme'],
  },
  { id: 'M002', title: 'Rolls-Royce depuis la concession', playable: false, brief: 'Transporter une Rolls-Royce Phantom depuis Prestige Motors.', reward: 18000, difficulty: 2, requirement: 'Prochaine version — réputation ★★★½' },
  { id: 'M003', title: 'Trois BMW, trois clients', playable: false, brief: 'Collecter trois BMW chez différents clients.', reward: 26000, difficulty: 3, requirement: 'Prochaine version — camion transporteur 2 places' },
  { id: 'M004', title: 'Cinq supercars pour le 747', playable: false, brief: 'Charger cinq supercars dans un Boeing 747 cargo.', reward: 60000, difficulty: 4, requirement: 'Prochaine version — agents de chargement' },
  { id: 'M005', title: 'Livraison sans une rayure', playable: false, brief: 'Livrer une voiture rare sans aucun dommage.', reward: 40000, difficulty: 4, requirement: 'Prochaine version — réputation ★★★★' },
  { id: 'M006', title: 'Collection privée', playable: false, brief: 'Organiser le transport d’une collection automobile complète.', reward: 120000, difficulty: 5, requirement: 'Prochaine version — transporteur fermé VIP' },
];

// Variantes pour rendre le contrat M001 rejouable
export const CLIENTS = [
  { name: 'M. Delacroix', title: 'Collectionneur', voice: 'Elle part pour Dubaï ce soir. Je compte sur vous : pas une rayure.' },
  { name: 'Mme Valmont', title: 'Cheffe d’entreprise', voice: 'Elle rejoint ma résidence de Monaco. On m’a dit que vous étiez les meilleurs.' },
  { name: 'M. Okafor', title: 'Pilote automobile', voice: 'Je l’expédie pour un salon à Genève. Traitez-la comme si c’était la vôtre.' },
  { name: 'Mme Ishikawa', title: 'Architecte', voice: 'Destination Tokyo. Le timing est serré, mais je préfère la voir arriver intacte.' },
];
export const PAINTS = [
  { name: 'Rosso Corsa', color: 0xc8102e }, { name: 'Giallo Modena', color: 0xf2c200 },
  { name: 'Blu Pozzi', color: 0x1f3f8f }, { name: 'Nero Daytona', color: 0x0d0f12 }, { name: 'Bianco Avus', color: 0xeeeeea },
];
