// Catalogue des contrats : chacun se débloque quand le précédent est réussi.
export const MISSIONS = [
  { id: 'M001', cars: ['ferrari_f8', 'ferrari_roma', 'mclaren_720s'], title: 'Récupération VIP — Villa Azur', site: 'villa', reward: 14500, difficulty: 1, timeLimit: 420,
    brief: 'Un collectionneur expédie sa supercar à l’étranger. Récupérez-la à la Villa Azur, ramenez-la à l’aéroport, inspectez-la puis chargez-la et arrimez-la dans l’avion cargo.' },
  { id: 'M002', cars: ['lambo_revuelto', 'lambo_svj', 'aston_db11'], title: 'Supercar neuve — Prestige Motors', site: 'dealer', reward: 18000, difficulty: 2, timeLimit: 390,
    brief: 'La concession Prestige Motors exporte une voiture neuve, zéro kilomètre. Allez la chercher devant le showroom, à l’ouest de la ville.' },
  { id: 'M003', cars: ['porsche_gt3', 'bmw_m4csl', 'amg_gt'], title: 'Livraison express — Résidence des Pins', site: 'pins', reward: 22000, difficulty: 3, timeLimit: 270,
    brief: 'Le vol cargo part plus tôt que prévu : vous avez 4 min 30 entre la remise des clés et la zone de réception.' },
  { id: 'M004', cars: ['rolls_phantom', 'rolls_cullinan'], title: 'Convoi de nuit — Villa Azur', site: 'villa', reward: 26000, difficulty: 3, timeLimit: 400, night: true,
    brief: 'Prise en charge de nuit. Phares obligatoires pendant tout le trajet : rouler sans feux est sanctionné.' },
  { id: 'M005', cars: ['bugatti_chiron'], title: 'Livraison sans une rayure', site: 'dealer', reward: 40000, difficulty: 4, timeLimit: 420, zeroDamage: true,
    brief: 'Pièce unique de la concession. Le moindre dommage (plus de 0,5 %) fait échouer le contrat.' },
  { id: 'M006', cars: ['lambo_urus', 'g63', 'bmw_x5m', 'bmw_i8'], title: 'Le client le plus exigeant', site: 'pins', reward: 60000, difficulty: 5, timeLimit: 300, zeroDamage: true, noSpeeding: true,
    brief: 'Zéro dommage, aucun excès de vitesse en zone cargo et 5 minutes maximum. Réussir ce contrat fait de vous la référence du secteur.' },
];
// Un contrat est débloqué quand le précédent a été RÉUSSI (note ≥ 2,5 / 5 et exigences respectées)
export function isUnlocked(profile, idx) { return idx === 0 || !!profile?.completed?.[MISSIONS[idx - 1].id]?.count; }

// Variantes pour rendre le contrat M001 rejouable
export const CLIENTS = [
  { name: 'M. Delacroix', title: 'Collectionneur', voice: 'Elle part pour Dubaï ce soir. Je compte sur vous : pas une rayure.' },
  { name: 'Mme Valmont', title: 'Cheffe d’entreprise', voice: 'Elle rejoint ma résidence de Monaco. On m’a dit que vous étiez les meilleurs.' },
  { name: 'M. Okafor', title: 'Pilote automobile', voice: 'Je l’expédie pour un salon à Genève. Traitez-la comme si c’était la vôtre.' },
  { name: 'Mme Ishikawa', title: 'Architecte', voice: 'Destination Tokyo. Le timing est serré, mais je préfère la voir arriver intacte.' },
];
export const PAINTS = [
  { name: 'Rosso Corsa', color: 0xc8102e }, { name: 'Giallo Modena', color: 0xf2c200 }, { name: 'Bleu nuit', color: 0x1f3f8f },
  { name: 'Noir profond', color: 0x0d0f12 }, { name: 'Blanc nacré', color: 0xeeeeea }, { name: 'Gris argent', color: 0x9aa1a8 },
  { name: 'Vert anglais', color: 0x234a35 }, { name: 'Orange Arancio', color: 0xf28c00 },
];
