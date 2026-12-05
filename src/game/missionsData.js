// Catalogue des contrats : chacun se débloque quand le précédent est réussi.
export const MISSIONS = [
  { id: 'M001', cars: ['ferrari_f8', 'ferrari_roma', 'mclaren_720s'], title: 'Villa Azur → Aéroport', site: 'villa', dest: 'airport', reward: 4500, difficulty: 1, timeLimit: 420,
    brief: 'Un collectionneur fait livrer sa supercar au parking Arrivées VIP de l’aéroport. Récupérez-la à la Villa Azur avec le fourgon et la remorque, chargez-la au treuil puis livrez-la.' },
  { id: 'M002', cars: ['lambo_revuelto', 'lambo_svj', 'aston_db11'], title: 'Prestige Motors → Villa Azur', site: 'dealer', dest: 'villa', reward: 6000, difficulty: 2, timeLimit: 480,
    brief: 'Livraison d’une voiture neuve, zéro kilomètre : de la concession, à l’ouest, jusqu’à la villa de son nouveau propriétaire, à l’est.' },
  { id: 'M003', cars: ['porsche_gt3', 'bmw_m4csl', 'amg_gt'], title: 'Express — Résidence des Pins → Prestige Motors', site: 'pins', dest: 'dealer', reward: 7500, difficulty: 3, timeLimit: 330,
    brief: 'Révision urgente à la concession : 5 min 30 entre le chargement et la livraison.' },
  { id: 'M004', cars: ['rolls_phantom', 'rolls_cullinan'], title: 'Convoi de nuit — Villa Azur → Résidence des Pins', site: 'villa', dest: 'pins', reward: 9000, difficulty: 3, timeLimit: 400, night: true,
    brief: 'Transfert de nuit. Phares obligatoires pendant tout le trajet.' },
  { id: 'M005', cars: ['bugatti_chiron'], title: 'Sans une rayure — Prestige Motors → Aéroport', site: 'dealer', dest: 'airport', reward: 15000, difficulty: 4, timeLimit: 480, zeroDamage: true,
    brief: 'Pièce unique. Le moindre dommage (plus de 0,5 %) fait échouer le contrat : freinez tôt, la remorque pousse.' },
  { id: 'M006', cars: ['lambo_urus', 'g63', 'bmw_x5m', 'bmw_i8'], title: 'Le client le plus exigeant — Pins → Villa Azur', site: 'pins', dest: 'villa', reward: 22000, difficulty: 5, timeLimit: 300, zeroDamage: true,
    brief: 'Zéro dommage et 5 minutes maximum. Réussir ce contrat fait de vous la référence du secteur.' },
];
// Un contrat est débloqué quand le précédent a été RÉUSSI (note ≥ 2,5 / 5 et exigences respectées)
export function isUnlocked(profile, idx) { return idx === 0 || !!profile?.completed?.[MISSIONS[idx - 1].id]?.count; }

// Variantes pour rendre le contrat M001 rejouable
export const CLIENTS = [
  { name: 'M. Delacroix', title: 'Collectionneur', voice: 'Je compte sur vous : pas une rayure.' },
  { name: 'Mme Valmont', title: 'Cheffe d’entreprise', voice: 'On m’a dit que vous étiez les meilleurs.' },
  { name: 'M. Okafor', title: 'Pilote automobile', voice: 'Traitez-la comme si c’était la vôtre.' },
  { name: 'Mme Ishikawa', title: 'Architecte', voice: 'Le timing est serré, mais je préfère la voir arriver intacte.' },
];
export const PAINTS = [
  { name: 'Rosso Corsa', color: 0xc8102e }, { name: 'Giallo Modena', color: 0xf2c200 }, { name: 'Bleu nuit', color: 0x1f3f8f },
  { name: 'Noir profond', color: 0x0d0f12 }, { name: 'Blanc nacré', color: 0xeeeeea }, { name: 'Gris argent', color: 0x9aa1a8 },
  { name: 'Vert anglais', color: 0x234a35 }, { name: 'Orange Arancio', color: 0xf28c00 },
];
