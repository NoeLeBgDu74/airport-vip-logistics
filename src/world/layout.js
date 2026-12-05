// Plan du monde (mètres, Y vers le haut, -Z = nord vers la piste). Point unique de vérité pour monde, GPS et missions.
export const L = {
  runway: { z: -480, len: 1900, w: 45 },
  taxiway: { z: -395, len: 1500, w: 23 },
  apron: { x0: -240, x1: 260, z0: -340, z1: -108 },
  stand: { x: 70, z: -150 },          // pointe du nez de l'avion cargo (nez vers +Z)
  stand2: { x: 185, z: -165 },        // second avion stationné (décor)
  hq: { x: -75, z: -45, w: 34, d: 18 },
  kiosk: { x: -54, z: -33 },          // borne des contrats devant le siège
  spawn: { x: -35.4, z: -40.2, yaw: -Math.PI / 2 }, // juste à côté de la portière du fourgon
  van: { x: -38, z: -42, yaw: 0 },
  reception: { x: -25, z: -128, w: 7, l: 11 }, // zone de réception / déchargement
  gate: { x: 0, z: -20 },
  fence: { x0: -980, x1: 980, z0: -590, z1: -20 },
  roundabout: { x: 0, z: 300, r: 22 },
  villa: { x: 335, z: 300 },
  villaCar: { x: 327, z: 300, yaw: -Math.PI / 2 },
  client: { x: 324, z: 304.5 },
  dealer: { x: -345, z: 300 },
};

// Graphe routier pour le GPS (nœuds + arêtes)
export const ROAD_NODES = {
  apron: [0, -112], hqj: [0, -45], hq: [-32, -45], gate: [0, -20],
  rbN: [0, 278], rbE: [22, 300], rbS: [0, 322], rbW: [-22, 300],
  villaGate: [292, 300], villa: [318, 300], dealer: [-318, 300], south: [0, 560],
  stand: [70, -126], recep: [-25, -128],
};
export const ROAD_EDGES = [
  ['apron', 'hqj'], ['hqj', 'hq'], ['hqj', 'gate'], ['gate', 'rbN'],
  ['rbN', 'rbE'], ['rbE', 'rbS'], ['rbS', 'rbW'], ['rbW', 'rbN'],
  ['rbE', 'villaGate'], ['villaGate', 'villa'], ['rbW', 'dealer'], ['rbS', 'south'],
  ['apron', 'stand'], ['apron', 'recep'],
];
// Tronçons de route visibles : [nœud A, nœud B, largeur]
export const ROADS = [
  ['apron', 'hqj', 11], ['hqj', 'hq', 9], ['hqj', 'gate', 11], ['gate', 'rbN', 11],
  ['rbE', 'villaGate', 10], ['rbW', 'dealer', 10], ['rbS', 'south', 10],
];
