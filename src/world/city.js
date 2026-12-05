// Extérieur : routes, rond-point, quartier d'affaires, lampadaires, palmiers, villa du client, concession
import * as THREE from 'three';
import { L, ROADS, ROAD_NODES } from './layout.js';
import { Batch, boxGeo, place, plane, strip, mat, emissive } from './builder.js';
import { addSign } from './airport.js';
import * as T from '../core/textures.js';

const rnd = (a, b) => a + Math.random() * (b - a);
let seed = 7; const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function buildCity(ctx) {
  const { scene, phys, env } = ctx;
  const root = new THREE.Group(); root.name = 'city'; scene.add(root);
  const B = new Batch();
  const sidewalkM = T.concrete(1, 1, 0xd0ccc4); env.addWet(sidewalkM);
  const curbM = mat(0xb9b6ae, 0.8);

  // ---------- Routes ----------
  for (const [a, b, w] of ROADS) {
    const [x1, z1] = ROAD_NODES[a], [x2, z2] = ROAD_NODES[b];
    const s = strip(x1, z1, x2, z2, w, 0.02);
    const m = T.roadMat(s.len, w); env.addWet(m);
    const mesh = new THREE.Mesh(s.geo, m); mesh.receiveShadow = true; root.add(mesh);
    // trottoirs en dehors de l'aéroport
    if (z1 > -15 || z2 > -15) for (const side of [-1, 1]) {
      const nx = Math.cos(s.yaw) * side, nz = -Math.sin(s.yaw) * side, off = w / 2 + 2;
      const sw = strip(x1 + nx * off, z1 + nz * off, x2 + nx * off, z2 + nz * off, 4, 0.03);
      B.add(sw.geo, sidewalkM);
    }
  }
  // Rond-point : anneau + îlot central paysager (collision)
  const rb = L.roundabout;
  const ringM = new THREE.MeshStandardMaterial({ map: T.tex(T.asphaltCanvas(), 6, 1), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }); env.addWet(ringM);
  const ring = new THREE.Mesh(new THREE.RingGeometry(rb.r - 6, rb.r + 6, 64).rotateX(-Math.PI / 2), ringM); ring.position.set(rb.x, 0.021, rb.z); ring.receiveShadow = true; root.add(ring);
  const lineM = mat(0xeeeeea, 0.6, 0, { polygonOffset: true, polygonOffsetFactor: -4 });
  for (const r of [rb.r - 5.6, rb.r + 5.6]) { const l = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r + 0.12, 64).rotateX(-Math.PI / 2), lineM); l.position.set(rb.x, 0.03, rb.z); root.add(l); }
  const island = new THREE.Mesh(new THREE.CylinderGeometry(rb.r - 6, rb.r - 5.8, 0.3, 48), T.grass(6, 6)); island.position.set(rb.x, 0.15, rb.z); island.receiveShadow = true; root.add(island);
  phys.cyl(rb.x, 0.6, rb.z, 0.6, rb.r - 6);
  // sculpture centrale : aile stylisée + logo
  const sculpt = new THREE.Group();
  const wingM = mat(0xdfe4ea, 0.15, 1);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9, 3.2), wingM); wing.position.y = 4.6; wing.rotation.z = 0.35; sculpt.add(wing);
  const wing2 = wing.clone(); wing2.rotation.z = -0.35; wing2.position.x = 2.5; sculpt.add(wing2);
  const plinth = new THREE.Mesh(boxGeo(6, 0.8, 4), mat(0x1d2127, 0.5)); plinth.position.set(1.2, 0.6, 0); sculpt.add(plinth);
  sculpt.position.set(rb.x - 1.2, 0, rb.z); sculpt.traverse(o => { o.castShadow = true; }); root.add(sculpt);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; addPalm(B, rb.x + Math.cos(a) * (rb.r - 9), rb.z + Math.sin(a) * (rb.r - 9), 0.8); }

  // ---------- Quartier d'affaires le long de l'avenue (z 30 → 260) ----------
  const kinds = ['glass', 'office', 'white', 'glass', 'office'];
  const roofM = mat(0x3a3f46, 0.85);
  const mats = {}; const facadeOf = (k, sx, sy) => { const key = k; if (!mats[key]) { mats[key] = T.facadeMat(k, 1, 1); env.addNight(mats[key], 1.5); } return mats[key]; };
  for (const side of [-1, 1]) {
    let z = 30;
    while (z < 255) {
      const d = 16 + srand() * 18, w = 16 + srand() * 20, h = 10 + srand() * (z > 120 && z < 220 ? 46 : 22);
      const x = side * (17 + w / 2 + srand() * 6), cz = z + d / 2, k = kinds[(srand() * kinds.length) | 0];
      B.add(place(boxGeo(w, h, d, 3.6), x, h / 2, cz), facadeOf(k));
      B.add(place(boxGeo(w + 0.6, 0.6, d + 0.6), x, h + 0.3, cz), roofM);
      if (srand() < 0.5) B.add(place(boxGeo(w * 0.4, 2.5, d * 0.4), x + rnd(-2, 2), h + 1.8, cz), roofM);
      phys.box(x, h / 2, cz, w / 2, h / 2, d / 2);
      z += d + 6 + srand() * 6;
    }
  }
  // enseignes de quartier
  addSign(root, 'NEWGEN', 'BUSINESS DISTRICT', -14.5, 5.5, 26, 9, 2.2, env, Math.PI / 2, true);

  // ---------- Lampadaires (instanciés) + palmiers le long des routes ----------
  const poleM = mat(0x2b3036, 0.45, 0.7), lampM = emissive(0xffd7a0, 0); env.addNight(lampM, 6);
  const poles = [];
  const alongRoad = (a, b, w, step, fn) => { const [x1, z1] = ROAD_NODES[a], [x2, z2] = ROAD_NODES[b]; const len = Math.hypot(x2 - x1, z2 - z1), yaw = Math.atan2(x2 - x1, z2 - z1); for (let t = step / 2; t < len; t += step) for (const side of [-1, 1]) { const px = x1 + (x2 - x1) * t / len + Math.cos(yaw) * side * (w / 2 + 1.2), pz = z1 + (z2 - z1) * t / len - Math.sin(yaw) * side * (w / 2 + 1.2); fn(px, pz, yaw, side); } };
  for (const [a, b, w] of ROADS) {
    alongRoad(a, b, w, 34, (x, z, yaw, side) => poles.push([x, z, yaw + (side > 0 ? Math.PI : 0)]));
    const [x1, z1] = ROAD_NODES[a]; if (z1 > -15) alongRoad(a, b, w + 5, 22, (x, z) => { if (Math.abs(z - 300) > 30 || Math.abs(x) > 40) addPalm(B, x, z, 0.9 + srand() * 0.3); });
  }
  const pG = new THREE.CylinderGeometry(0.12, 0.18, 8, 6).translate(0, 4, 0);
  const aG = boxGeo(0.12, 0.12, 2.2).translate(0, 7.9, 1.0);
  const hG = boxGeo(0.5, 0.18, 0.9).translate(0, 7.8, 2.0);
  for (const [x, z, yaw] of poles) {
    B.add(place(pG.clone(), x, 0, z, yaw + Math.PI / 2 * 0 - Math.PI / 2), poleM);
    B.add(place(aG.clone(), x, 0, z, yaw - Math.PI / 2), poleM);
    B.add(place(hG.clone(), x, 0, z, yaw - Math.PI / 2), lampM);
  }

  // ---------- Villa du client (Villa Azur) ----------
  buildVilla(root, B, phys, env, L.villa.x, L.villa.z);
  // villas voisines (décor) le long de la route est
  for (const [x, z] of [[120, 262], [190, 262], [120, 338], [200, 340]]) buildSmallVilla(B, phys, x, z, z < 300);

  // ---------- Concession « Prestige Motors » (ouest) ----------
  const dl = L.dealer;
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0x9fb8cc, roughness: 0.05, metalness: 0.1, transmission: 0, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const dark = mat(0x16191d, 0.45, 0.5);
  B.add(place(boxGeo(44, 0.5, 28), dl.x - 6, 0.25, dl.z), mat(0xe8e8e8, 0.25, 0.1));
  B.add(place(boxGeo(46, 1.2, 30), dl.x - 6, 8.6, dl.z), dark);
  B.add(place(boxGeo(1, 8, 30), dl.x - 28.5, 4, dl.z), dark);
  for (const sz of [-1, 1]) B.add(place(boxGeo(44, 8, 0.3), dl.x - 6, 4, dl.z + sz * 14.8), glassM);
  B.add(place(boxGeo(0.3, 8, 28), dl.x + 16.5, 4, dl.z), glassM);
  phys.box(dl.x - 6, 4, dl.z - 14.8, 22, 4, 0.3); phys.box(dl.x - 6, 4, dl.z + 14.8, 22, 4, 0.3); phys.box(dl.x - 28.5, 4, dl.z, 0.5, 4, 15);
  phys.box(dl.x + 16.5, 4, dl.z - 9, 0.3, 4, 5); phys.box(dl.x + 16.5, 4, dl.z + 9, 0.3, 4, 5); // ouverture centrale
  addSign(root, 'PRESTIGE MOTORS', 'CONCESSION · VÉHICULES D’EXCEPTION', dl.x + 16.8, 10.6, dl.z, 18, 4, env, Math.PI / 2);
  ctx.showroomSlots = [[dl.x - 16, dl.z - 6, 0.4], [dl.x - 4, dl.z - 6, -0.4], [dl.x - 16, dl.z + 6, 2.7], [dl.x - 4, dl.z + 6, 3.5]];

  B.build(root);
  return root;
}

// Palmier : tronc légèrement courbé + palmes
const trunkM = new THREE.MeshStandardMaterial({ color: 0x7a634a, roughness: 0.95 });
const frondM = new THREE.MeshStandardMaterial({ color: 0x3f6a2c, roughness: 0.8, side: THREE.DoubleSide });
export function addPalm(B, x, z, s = 1) {
  const h = 9 * s, lean = rnd(-0.12, 0.12);
  B.add(place(new THREE.CylinderGeometry(0.18 * s, 0.32 * s, h, 7).translate(0, h / 2, 0), x, 0, z, 0, lean, lean * 0.5), trunkM);
  const tx = x + Math.sin(lean * 0.5) * -h * 0.5, tz = z + Math.sin(lean) * h * 0.5;
  for (let k = 0; k < 8; k++) {
    const g = new THREE.PlaneGeometry(1.1 * s, 4.6 * s, 1, 4); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const yy = p.getY(i) + 2.3 * s; p.setY(i, yy); p.setZ(i, -Math.pow(yy / (4.6 * s), 2) * 1.8 * s); p.setX(i, p.getX(i) * (1 - yy / (5 * s))); }
    g.rotateX(-1.0); g.computeVertexNormals();
    B.add(place(g, tx, h - 0.2, tz, k / 8 * Math.PI * 2 + rnd(-0.2, 0.2)), frondM);
  }
}

function buildVilla(root, B, phys, env, cx, cz) {
  const white = mat(0xf1efe9, 0.75), stone = T.concrete(2, 2, 0xe7dccb), dark = mat(0x1e2226, 0.4, 0.5), wood = mat(0x8a5a36, 0.7);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x8fb0c4, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45, emissive: 0xffd9a0, emissiveIntensity: 0 });
  env.addNight(glass, 0.6);
  // terrain clos 80 x 64, ouvert à l'ouest
  const W = 80, D = 64, x0 = cx - 20;
  B.add(plane(W, D, x0 + W / 2 - 20 + 20, cz, 0.01, 0), T.grass(10, 8));
  const wall = (x, z, w, d) => { B.add(place(boxGeo(w, 2.2, d, 2), x, 1.1, z), white); phys.box(x, 1.1, z, w / 2, 1.1, d / 2); };
  wall(x0 + W / 2, cz - D / 2, W, 0.5); wall(x0 + W / 2, cz + D / 2, W, 0.5); wall(x0 + W, cz, 0.5, D);
  wall(x0, cz - 19, 0.5, 26); wall(x0, cz + 19, 0.5, 26); // portail ouvert de 12 m
  for (const s of [-1, 1]) { B.add(place(boxGeo(1, 3, 1), x0, 1.5, cz + s * 6.3), stone); phys.box(x0, 1.5, cz + s * 6.3, 0.5, 1.5, 0.5); }
  // allée pavée
  B.add(plane(40, 12, x0 + 20, cz, 0.022), T.concrete(5, 2, 0xd9cdb8));
  // maison : deux volumes blancs décalés + baies vitrées + toit plat débordant
  const hx = cx + 22, hz = cz;
  const vol = (w, h, d, x, y, z) => { B.add(place(boxGeo(w, h, d, 3), x, y, z), white); phys.box(x, y, z, w / 2, h / 2, d / 2); };
  vol(16, 4, 30, hx, 2, hz);
  vol(14, 3.6, 20, hx + 1, 5.8, hz - 4);
  B.add(place(boxGeo(19, 0.35, 34), hx - 1, 4.15, hz), dark);
  B.add(place(boxGeo(18, 0.35, 24), hx, 7.75, hz - 4), dark);
  B.add(place(boxGeo(0.2, 3.2, 26), hx - 8.05, 1.9, hz), glass);
  B.add(place(boxGeo(0.2, 2.8, 16), hx - 6.05, 5.8, hz - 4), glass);
  // garage ouvert + auvent bois
  B.add(place(boxGeo(10, 0.3, 8), hx - 13, 3.4, hz - 22), wood);
  for (const s of [-1, 1]) { B.add(place(boxGeo(0.25, 3.3, 0.25), hx - 17.5, 1.65, hz - 22 + s * 3.7), dark); phys.box(hx - 17.5, 1.65, hz - 22 + s * 3.7, 0.15, 1.65, 0.15); }
  // piscine + terrasse
  B.add(plane(14, 22, hx - 14, hz + 18, 0.03), T.concrete(3, 4, 0xe9e1d2));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8, 16).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x2aa6c9, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85, clearcoat: 1 }));
  water.position.set(hx - 14, 0.06, hz + 18); root.add(water);
  for (const [x, z] of [[x0 + 4, cz - 10], [x0 + 4, cz + 10], [x0 + 14, cz - 10], [x0 + 14, cz + 10], [hx + 9, hz + 28], [hx - 22, hz + 28]]) addPalm(B, x, z, 1);
  // haies
  const hedge = mat(0x2f4a24, 0.95);
  for (const s of [-1, 1]) B.add(place(boxGeo(26, 1.4, 1.2), x0 + 14, 0.7, cz + s * 7.5), hedge);
  // plaque de la villa
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: T.textTexture('VILLA AZUR', { w: 512, h: 128, bg: '#1a1d22', color: '#e8d3a3', font: '600 64px Bahnschrift, sans-serif' }) }));
  p.position.set(x0 - 0.55, 1.9, cz - 9); p.rotation.y = -Math.PI / 2; root.add(p);
  const lampM = emissive(0xffcf8a, 0); env.addNight(lampM, 4);
  for (const s of [-1, 1]) B.add(place(new THREE.SphereGeometry(0.25, 8, 6), x0 - 0.1, 3.3, cz + s * 6.3), lampM);
  const pl = new THREE.PointLight(0xffc98a, 0, 30, 1.6); pl.position.set(x0 + 8, 4, cz); root.add(pl); env.addNightLight(pl, 60);
}

function buildSmallVilla(B, phys, x, z, north) {
  const white = mat(0xebe7de, 0.8), roof = mat(0xa5543a, 0.8), hedge = mat(0x30502a, 0.95);
  const w = 16, d = 12;
  B.add(place(boxGeo(w, 6, d, 3), x, 3, z + (north ? -10 : 10)), white);
  B.add(place(new THREE.ConeGeometry(11, 3.5, 4).rotateY(Math.PI / 4).scale(1, 1, d / w), x, 7.7, z + (north ? -10 : 10)), roof);
  phys.box(x, 3, z + (north ? -10 : 10), w / 2, 3, d / 2);
  B.add(place(boxGeo(34, 1.3, 1), x, 0.65, z + (north ? 5 : -5)), hedge);
  addPalm(B, x - 12, z + (north ? -2 : 2), 0.9); addPalm(B, x + 12, z + (north ? -2 : 2), 1.05);
}
