// Catalogue des véhicules. `models` : fichiers GLB essayés dans l'ordre ; le premier trouvé est utilisé.
// Pour remplacer un modèle provisoire, déposer le GLB à l'emplacement indiqué (voir README / ASSETS_CREDITS.md).
export const CATALOG = {
  lamborghini_huracan: {
    name: 'Lamborghini Huracán EVO', brand: 'Lamborghini', category: 'supercar', value: 265000,
    models: ['assets/models/cars/lamborghini_huracan.glb', 'assets/models/ferrari.glb'],
    placeholderNote: 'Modèle provisoire : Ferrari 458 Italia (CC-BY). Déposez assets/models/cars/lamborghini_huracan.glb pour le remplacer.',
    paint: 0x6fbf2a, length: 4.52, mass: 1420, power: 470000, fmax: 1.15, vmax: 325, gears: 7, idle: 1000, redline: 8500,
    grip: 2.7, steer: 0.52, awd: true, susp: { rest: 0.22, k: 52, travel: 0.16 },
    sound: { base: 46, ratio2: 0.5, mix2: 0.22, cut: 900, cutThr: 2600, rumble: 0.18, gain: 0.26, type2: 'square', rate: [0.62, 2.25], body: 0.55, cutS: 2200, gainS: 0.6 },
    fuel: 83, consumption: 16,
  },
  ferrari_458: {
    name: 'Ferrari 458 Spider', brand: 'Ferrari', category: 'supercar', value: 245000,
    models: ['assets/models/ferrari.glb'], paint: 0xc8102e, length: 4.53, mass: 1480, power: 418000, fmax: 1.05, vmax: 325, gears: 7, idle: 1000, redline: 9000,
    grip: 2.6, steer: 0.52, awd: false, driveRear: true, susp: { rest: 0.22, k: 52, travel: 0.16 },
    sound: { base: 50, ratio2: 0.5, mix2: 0.24, cut: 1000, cutThr: 2800, rumble: 0.15, gain: 0.26, type2: 'square', rate: [0.66, 2.4], body: 0.45, cutS: 2400, gainS: 0.6 }, fuel: 86, consumption: 15,
  },
  van_newgen: {
    name: 'Fourgon de service NewGen', brand: 'NewGen', category: 'service', value: 52000, procedural: 'van',
    placeholderNote: 'Modèle procédural provisoire (aucun GLB de fourgon fourni).',
    paint: 0x15191f, length: 5.9, width: 2.02, mass: 2500, power: 140000, fmax: 0.8, vmax: 165, gears: 6, idle: 800, redline: 4600,
    grip: 1.9, steer: 0.6, awd: false, driveRear: true, wheelR: 0.37, wheels: [[0.88, 1.85], [-0.88, 1.85], [0.88, -1.75], [-0.88, -1.75]],
    susp: { rest: 0.3, k: 38, travel: 0.22 }, seat: [0.45, 1.85, 1.25],
    sound: { base: 26, ratio2: 0.5, mix2: 0.12, cut: 380, cutThr: 900, rumble: 0.45, gain: 0.24, type2: 'triangle', rate: [0.42, 1.15], body: 0.9, cutS: 700, cutThrS: 1600, gainS: 0.55 },
    fuel: 75, consumption: 11,
  },
};
