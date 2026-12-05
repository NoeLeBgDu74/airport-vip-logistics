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
    name: 'Mercedes-Benz Sprinter NewGen', brand: 'NewGen', category: 'service', value: 52000, procedural: 'van',
    placeholderNote: '',
    paint: 0x15191f, length: 5.9, width: 2.02, mass: 2500, power: 140000, fmax: 0.8, vmax: 165, gears: 6, idle: 800, redline: 4600,
    grip: 1.9, steer: 0.6, awd: false, driveRear: true, wheelR: 0.37, wheels: [[0.88, 1.85], [-0.88, 1.85], [0.88, -1.75], [-0.88, -1.75]],
    susp: { rest: 0.3, k: 38, travel: 0.22 }, seat: [0.45, 1.82, 0.9],
    sound: { base: 26, ratio2: 0.5, mix2: 0.12, cut: 380, cutThr: 900, rumble: 0.45, gain: 0.24, type2: 'triangle', rate: [0.42, 1.15], body: 0.9, cutS: 700, cutThrS: 1600, gainS: 0.55 },
    fuel: 75, consumption: 11,
  },
};

// ---------- Voitures clients : modèles réels (Sketchfab, CC-BY 4.0, via la bibliothèque pedrosoandre/carros) ----------
// Chaque voiture a sa propre conduite : masse, puissance, adhérence, braquage, transmission, suspension, son.
const SND = {
  v8t: { base: 44, ratio2: 0.5, mix2: 0.2, cut: 850, cutThr: 2400, rumble: 0.22, gain: 0.26, type2: 'square', rate: [0.6, 2.1], body: 0.55, cutS: 2000, gainS: 0.6 },
  v10: { base: 50, ratio2: 0.5, mix2: 0.26, cut: 1000, cutThr: 2900, rumble: 0.14, gain: 0.26, type2: 'square', rate: [0.66, 2.45], body: 0.45, cutS: 2500, gainS: 0.6 },
  v12: { base: 54, ratio2: 0.5, mix2: 0.3, cut: 1100, cutThr: 3100, rumble: 0.12, gain: 0.27, type2: 'sawtooth', rate: [0.7, 2.55], body: 0.4, cutS: 2700, gainS: 0.62 },
  lux: { base: 34, ratio2: 0.5, mix2: 0.1, cut: 520, cutThr: 1300, rumble: 0.3, gain: 0.18, type2: 'triangle', rate: [0.5, 1.5], body: 0.8, cutS: 1100, gainS: 0.42 },
  i6: { base: 40, ratio2: 0.5, mix2: 0.18, cut: 800, cutThr: 2200, rumble: 0.2, gain: 0.25, type2: 'square', rate: [0.58, 2.0], body: 0.6, cutS: 1900, gainS: 0.58 },
  f6: { base: 48, ratio2: 0.5, mix2: 0.28, cut: 1050, cutThr: 3000, rumble: 0.16, gain: 0.27, type2: 'square', rate: [0.66, 2.6], body: 0.5, cutS: 2600, gainS: 0.62 },
  w16: { base: 38, ratio2: 0.5, mix2: 0.22, cut: 700, cutThr: 2100, rumble: 0.35, gain: 0.28, type2: 'sawtooth', rate: [0.55, 1.9], body: 0.7, cutS: 1700, gainS: 0.62 },
  suv: { base: 36, ratio2: 0.5, mix2: 0.16, cut: 650, cutThr: 1800, rumble: 0.32, gain: 0.25, type2: 'square', rate: [0.52, 1.75], body: 0.75, cutS: 1500, gainS: 0.58 },
};
const SPORT = { rest: 0.2, k: 56, travel: 0.14 }, GT = { rest: 0.24, k: 46, travel: 0.18 }, LUX = { rest: 0.28, k: 34, travel: 0.22 }, SUV = { rest: 0.3, k: 38, travel: 0.24 };
const car = (id, o) => ({ category: 'supercar', idle: 900, gears: 7, fuel: 80, consumption: 15, awd: false, driveRear: true, ...o,
  file: `assets/models/cars/${id}.glb`, models: [`assets/models/cars/${id}.glb`] });
Object.assign(CATALOG, {
  ferrari_f8: car('ferrari-f8', { name: 'Ferrari F8 Tributo', brand: 'Ferrari', value: 280000, paint: 0xc8102e, length: 4.61, wheelR: 0.345, mass: 1435, power: 530000, fmax: 1.15, vmax: 340, redline: 8000, grip: 2.75, steer: 0.5, susp: SPORT, sound: SND.v8t,
    paintMats: ['Ferrari_F8TributoRewardRecycled_2020Paint_Material'], credit: ['2020 Ferrari F8 Tributo', 'Ddiaz Design', 'https://sketchfab.com/3d-models/8a86c4d634f64f8b8ee836bc93fa6ac8'] }),
  ferrari_roma: car('ferrari-roma', { name: 'Ferrari Roma', brand: 'Ferrari', category: 'gt', value: 225000, paint: 0x1f3f8f, length: 4.66, wheelR: 0.345, mass: 1570, power: 456000, fmax: 1.05, vmax: 320, gears: 8, redline: 7500, grip: 2.5, steer: 0.52, susp: GT, sound: SND.v8t,
    paintMats: ['Ferrari_RomaRewardRecycled_2020Coloured_Material'], credit: ['2020 Ferrari Roma', 'Ddiaz Design', 'https://sketchfab.com/3d-models/cbc0c13c0fb54fc8bbfa79a9ff99e3aa'] }),
  lambo_svj: car('lamborghini-aventador-svj', { name: 'Lamborghini Aventador SVJ', brand: 'Lamborghini', value: 520000, paint: 0x6fbf2a, length: 4.94, wheelR: 0.36, mass: 1525, power: 566000, fmax: 1.2, vmax: 350, redline: 8700, grip: 2.85, steer: 0.47, awd: true, susp: SPORT, sound: SND.v12,
    credit: ['Lamborghini Aventador SVJ SDC (FREE)', 'SDC PERFORMANCE', 'https://sketchfab.com/3d-models/none-784e4656aca649cca55d6b18740a19b2'] }),
  lambo_revuelto: car('lamborghini-revuelto', { name: 'Lamborghini Revuelto', brand: 'Lamborghini', value: 610000, paint: 0xf28c00, length: 4.95, wheelR: 0.36, mass: 1770, power: 746000, fmax: 1.25, vmax: 350, gears: 8, redline: 9500, grip: 2.9, steer: 0.47, awd: true, susp: SPORT, sound: SND.v12,
    paintMats: ['Body'], credit: ['Free Lamborghini Revuelto', 'ALIEEEN', 'https://sketchfab.com/3d-models/none-cf52245eb68f48daa909c7ad2a8deaa3'] }),
  lambo_urus: car('lamborghini-urus', { flip: true, name: 'Lamborghini Urus', brand: 'Lamborghini', category: 'suv', value: 245000, paint: 0xf2c200, length: 5.11, wheelR: 0.39, mass: 2200, power: 478000, fmax: 1.0, vmax: 305, gears: 8, redline: 6800, grip: 2.35, steer: 0.55, awd: true, susp: SUV, sound: SND.suv, fuel: 85,
    paintMats: ['body'], credit: ['Lamborghini Urus 2018', 'Kai Xiang', 'https://sketchfab.com/3d-models/none-32964087f5d24c3e90482724ddfc2fef'] }),
  rolls_phantom: car('rolls-royce-phantom', { name: 'Rolls-Royce Phantom', brand: 'Rolls-Royce', category: 'luxe', value: 480000, paint: 0x101318, length: 5.76, wheelR: 0.4, mass: 2560, power: 420000, fmax: 0.75, vmax: 250, gears: 8, redline: 6000, idle: 700, grip: 2.0, steer: 0.58, susp: LUX, sound: SND.lux, fuel: 100,
    paintMats: ['car_body_in'], credit: ['rollsroyce phantom', 'Jaggu_wrld', 'https://sketchfab.com/3d-models/1a2f117c8f1b4324b5a5dd70d38d396b'] }),
  rolls_cullinan: car('rolls-royce-cullinan', { name: 'Rolls-Royce Cullinan', brand: 'Rolls-Royce', category: 'luxe', value: 390000, paint: 0xeeeeea, length: 5.34, wheelR: 0.41, mass: 2660, power: 420000, fmax: 0.75, vmax: 250, gears: 8, redline: 6000, idle: 700, grip: 2.0, steer: 0.58, awd: true, susp: LUX, sound: SND.lux, fuel: 100,
    paintMats: ['material'], credit: ['Rolls Royce Cullinan', 'NewViStudios', 'https://sketchfab.com/3d-models/61f16a1d5be2403abcdd8fa552f730f7'] }),
  bmw_m4csl: car('bmw-m4-csl', { name: 'BMW M4 CSL', brand: 'BMW', category: 'sport', value: 145000, paint: 0x8d9298, length: 4.8, wheelR: 0.34, mass: 1625, power: 405000, fmax: 1.1, vmax: 307, gears: 8, redline: 7200, grip: 2.55, steer: 0.54, susp: SPORT, sound: SND.i6,
    credit: ['BMW m4 CSL 2023', 'Black Snow', 'https://sketchfab.com/3d-models/none-26d05968e63b4fc28205cbb9abb0ea41'] }),
  bmw_i8: car('bmw-i8', { name: 'BMW i8', brand: 'BMW', category: 'sport', value: 140000, paint: 0xeeeeea, length: 4.69, wheelR: 0.34, mass: 1535, power: 275000, fmax: 0.95, vmax: 250, gears: 6, redline: 6500, grip: 2.35, steer: 0.54, awd: true, susp: GT, sound: SND.i6,
    paintMats: ['bBMW_i8Elite_2017Coloured_Material1'], credit: ['BMW i8 XS 2015 | www.vecarz.com', 'vecarz', 'https://sketchfab.com/3d-models/b7108d20560c43e2b0a2d1473b311cfb'] }),
  bmw_x5m: car('bmw-x5', { name: 'BMW X5 M Competition', brand: 'BMW', category: 'suv', value: 150000, paint: 0x0d0f12, length: 4.94, wheelR: 0.39, mass: 2310, power: 460000, fmax: 0.95, vmax: 290, gears: 8, redline: 7000, grip: 2.25, steer: 0.55, awd: true, susp: SUV, sound: SND.suv, fuel: 83,
    paintMats: ['Color_M08'], credit: ['2020 BMW X5 M Competition', 'David_Holiday', 'https://sketchfab.com/3d-models/9b211d525797457e988c903f67d0b753'] }),
  amg_gt: car('mercedes-benz-amg-gt', { flip: true, name: 'Mercedes-AMG GT', brand: 'Mercedes-Benz', category: 'sport', value: 135000, paint: 0x8d9298, length: 4.55, wheelR: 0.345, mass: 1615, power: 350000, fmax: 1.05, vmax: 304, redline: 7000, grip: 2.5, steer: 0.52, susp: GT, sound: SND.v8t,
    credit: ['Mercedes Benz AMG GT', 'Yan Carvalho', 'https://sketchfab.com/3d-models/661dcab94455463784651a3ebc63cfb9'] }),
  g63: car('mercedes-benz-mersedes-g63', { name: 'Mercedes-AMG G 63', brand: 'Mercedes-Benz', category: 'suv', value: 190000, paint: 0x0d0f12, length: 4.87, wheelR: 0.4, mass: 2560, power: 430000, fmax: 0.85, vmax: 240, gears: 9, redline: 6500, grip: 2.1, steer: 0.56, awd: true, susp: SUV, sound: SND.suv, fuel: 100,
    paintMats: ['bodypaint'], credit: ['Mersedes-Benz G63 AMG', 'Black Snow', 'https://sketchfab.com/3d-models/none-e5e2a1d2238048a1a494b3df983c16bb'] }),
  porsche_gt3: car('porsche-911-gt3', { name: 'Porsche 911 GT3', brand: 'Porsche', category: 'sport', value: 190000, paint: 0xeeeeea, length: 4.57, wheelR: 0.34, mass: 1435, power: 375000, fmax: 1.15, vmax: 318, redline: 9000, grip: 2.8, steer: 0.5, susp: SPORT, sound: SND.f6,
    credit: ['Porsche 911 GT3', 'ChevroletSS', 'https://sketchfab.com/3d-models/none-78d5c47ab2554c2592b7e499179a0792'] }),
  mclaren_720s: car('mclaren-720s', { name: 'McLaren 720S', brand: 'McLaren', value: 300000, paint: 0xf28c00, length: 4.54, wheelR: 0.345, flip: true, mass: 1420, power: 530000, fmax: 1.15, vmax: 341, redline: 8200, grip: 2.75, steer: 0.5, susp: SPORT, sound: SND.v8t,
    paintMats: ['body'], credit: ['2017 Mclaren 720s', '_shobh19', 'https://sketchfab.com/3d-models/f7bece69400f4640a4a3be746b44998b'] }),
  bugatti_chiron: car('bugatti-chiron', { flip: true, name: 'Bugatti Chiron Profilée', brand: 'Bugatti', category: 'hypercar', value: 3500000, paint: 0x1f3f8f, length: 4.54, wheelR: 0.36, mass: 1995, power: 1100000, fmax: 1.3, vmax: 380, redline: 6900, grip: 3.0, steer: 0.46, awd: true, susp: SPORT, sound: SND.w16, fuel: 100,
    paintMats: ['Meshpart128Mtl'], credit: ['2023 Bugatti Chiron Profilee', 'DisneyCars', 'https://sketchfab.com/3d-models/6da5092ee455446cb050e4c6b4a3ac05'] }),
  aston_db11: car('aston-martin-db11', { name: 'Aston Martin DB11', brand: 'Aston Martin', category: 'gt', value: 215000, paint: 0x2b4a3a, length: 4.74, wheelR: 0.35, mass: 1770, power: 470000, fmax: 1.0, vmax: 322, gears: 8, redline: 7000, grip: 2.45, steer: 0.53, susp: GT, sound: SND.v12,
    paintMats: ['amdb11_grey'], credit: ['Aston Martin db11', 'Black Snow', 'https://sketchfab.com/3d-models/0ce56f01b1ff40b3a4e36bc56873dbc7'] }),
});
// voitures confiées par les clients (tirées au sort selon le contrat)
export const CLIENT_CARS = ['ferrari_f8', 'ferrari_roma', 'lambo_svj', 'lambo_revuelto', 'lambo_urus', 'rolls_phantom', 'rolls_cullinan', 'bmw_m4csl', 'bmw_i8', 'bmw_x5m', 'amg_gt', 'g63', 'porsche_gt3', 'mclaren_720s', 'bugatti_chiron', 'aston_db11'];
// Fourgons (modèles réels, CC-BY 4.0)
Object.assign(CATALOG, {
  // Dépanneuse plateau : vrai modèle « LCT 3000 » (camion caisse) dont la caisse est découpée, plateau basculant ajouté
  truck_plateau: car('generico-caminhao', { name: 'Dépanneuse plateau LCT 3000', brand: 'LCT', category: 'service', value: 89000, paint: 0xf2f2ee, length: 6.02, wheelR: 0.42,
    mass: 4300, power: 120000, fmax: 0.55, vmax: 115, gears: 5, idle: 650, redline: 3200, grip: 1.8, steer: 0.52, susp: { rest: 0.32, k: 30, travel: 0.2 },
    sound: { base: 24, ratio2: 0.5, mix2: 0.12, cut: 340, cutThr: 800, rumble: 0.5, gain: 0.26, type2: 'triangle', rate: [0.4, 1.05], body: 0.95, cutS: 650, cutThrS: 1500, gainS: 0.6 },
    fuel: 120, consumption: 19, paintMats: ['lct3000_Bodymat'], hide: /Reardoor/, cutBox: { re: /Body_lct|_Bottom_|^wheelpart$/, zMax: 0.95, yMin: 0.42 },
    bed: { z0: 0.95, z1: -3.15, top: 1.12, w: 2.3 }, paintMetal: 0.1,
    credit: ['LCT 3000 ’95 - Low poly model', 'Daniel Zhabotinsky', 'https://sketchfab.com/3d-models/663a0953c038434a918cb85725c88ffa'] }),
  van_sprinter: car('mercedes-benz-sprinter', { name: 'Mercedes-Benz Sprinter NewGen', brand: 'Mercedes-Benz', category: 'service', value: 52000, paint: 0x15191f, length: 5.93, wheelR: 0.37,
    mass: 2500, power: 140000, fmax: 0.8, vmax: 165, gears: 6, idle: 800, redline: 4600, grip: 1.9, steer: 0.6, susp: { rest: 0.3, k: 38, travel: 0.22 },
    sound: { base: 26, ratio2: 0.5, mix2: 0.12, cut: 380, cutThr: 900, rumble: 0.45, gain: 0.24, type2: 'triangle', rate: [0.42, 1.15], body: 0.9, cutS: 700, cutThrS: 1600, gainS: 0.55 },
    fuel: 75, consumption: 11, paintMats: ['Color_A10'], seat: [0.45, 1.82, 0.9], hide: /Color_A13/, cab: 'van', cabHalf: 1.0,
    matColors: { '^Color_B02$': { c: 0x151515, r: 0.92 }, '^Color_A25$': { c: 0x8d939a, m: 0.9, r: 0.3 }, 'Glass': { c: 0x10161c, m: 0.3, r: 0.05, o: 0.55 },
      '^Color_A11$': { c: 0x1c1e21, r: 0.7 }, '^Color_A01_1$': { c: 0x24272b, r: 0.75 }, '^Material': { c: 0x10161c, m: 0.3, r: 0.05, o: 0.6 }, '^Color_A13$': { c: 0x2a2d31, r: 0.8 } }, credit: ['Mercedes-Benz Sprinter', 'Savelliy 07', 'https://sketchfab.com/3d-models/152f62800be34652af0545487129ca2e'] }),
});
