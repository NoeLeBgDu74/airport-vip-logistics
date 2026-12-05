// Aéroport : piste, taxiway, aire de trafic, terminal cargo, hangars, tour, siège NewGen, stockage, clôture, balisage
import * as THREE from 'three';
import { L } from './layout.js';
import { Batch, boxGeo, place, plane, strip, mat, emissive } from './builder.js';
import * as T from '../core/textures.js';

export function buildAirport(ctx) {
  const { scene, phys, env } = ctx;
  const root = new THREE.Group(); root.name = 'airport'; scene.add(root);
  const B = new Batch();

  // ---------- Sol ----------
  const grassM = T.grass(260, 260); env.addWet(grassM);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), grassM);
  ground.receiveShadow = true; scene.add(ground);
  phys.box(0, -0.5, 0, 2600, 0.5, 2600);

  // ---------- Piste ----------
  const rw = L.runway, rwM = T.asphalt(rw.len / 30, rw.w / 30); rwM.color.set(0x9a9a9a); env.addWet(rwM);
  B.add(plane(rw.len, rw.w + 10, 0, rw.z, 0.015, 0), rwM);
  const white = mat(0xf2f2ee, 0.6), yellow = mat(0xf2c21b, 0.6), orange = mat(0xff7a1a, 0.55);
  white.polygonOffset = yellow.polygonOffset = orange.polygonOffset = true; white.polygonOffsetFactor = yellow.polygonOffsetFactor = orange.polygonOffsetFactor = -4;
  for (let x = -rw.len / 2 + 120; x < rw.len / 2 - 120; x += 60) B.add(plane(30, 0.9, x, rw.z, 0.03), white); // axe
  for (const s of [-1, 1]) {
    B.add(plane(rw.len, 0.9, 0, rw.z + s * (rw.w / 2 - 1), 0.03), white); // bords
    for (let k = 0; k < 8; k++) { const zz = rw.z + (k - 3.5) * 4.6; B.add(plane(40, 2.2, s * (rw.len / 2 - 40), zz, 0.03), white); } // seuil « piano »
    for (let k = 0; k < 3; k++) for (const sz of [-1, 1]) B.add(plane(22, 1.6, s * (rw.len / 2 - 300 - k * 150), rw.z + sz * 9, 0.03), white); // zones de toucher
  }
  for (const [num, x, rot] of [['27', rw.len / 2 - 95, Math.PI / 2], ['09', -rw.len / 2 + 95, -Math.PI / 2]]) {
    const m = new THREE.MeshStandardMaterial({ map: T.textTexture(num, { w: 512, h: 512, font: '700 380px Bahnschrift, sans-serif' }), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), m); p.position.set(x, 0.035, rw.z); p.rotation.y = rot; root.add(p);
  }
  // ---------- Taxiway + bretelles ----------
  const tw = L.taxiway, twM = T.asphalt(tw.len / 30, 1); twM.color.set(0x8a8a8a); env.addWet(twM);
  B.add(plane(tw.len, tw.w, 0, tw.z, 0.016), twM);
  B.add(plane(tw.len, 0.4, 0, tw.z, 0.03), yellow);
  for (const x of [-700, -300, 100, 500, 700]) { // bretelles piste <-> taxiway
    B.add(plane(tw.w, rw.z - tw.z < 0 ? tw.z - rw.z : 80, x, (tw.z + rw.z) / 2, 0.017), twM);
    B.add(plane(0.4, tw.z - rw.z, x, (tw.z + rw.z) / 2, 0.031), yellow);
  }
  for (const x of [-140, 70, 185]) { // liaisons aire de trafic -> taxiway
    B.add(plane(tw.w, tw.z - L.apron.z0 < 0 ? L.apron.z0 - tw.z : 60, x, (tw.z + L.apron.z0) / 2, 0.017), twM);
    B.add(plane(0.4, L.apron.z0 - tw.z, x, (tw.z + L.apron.z0) / 2, 0.031), yellow);
  }
  // ---------- Aire de trafic (béton) ----------
  const ap = L.apron, apW = ap.x1 - ap.x0, apD = ap.z1 - ap.z0;
  const apM = T.concrete(apW / 20, apD / 20); env.addWet(apM);
  B.add(plane(apW, apD, (ap.x0 + ap.x1) / 2, (ap.z0 + ap.z1) / 2, 0.012), apM);
  // ligne de guidage du poste avion + barre d'arrêt + marquages
  for (const st of [L.stand, L.stand2]) {
    B.add(plane(0.35, 190, st.x, st.z - 95 + 2, 0.028), yellow);
    B.add(plane(8, 0.5, st.x, st.z - 3, 0.028), yellow);
    for (const s of [-1, 1]) B.add(plane(0.3, 75, st.x + s * 34, st.z - 40, 0.028), mat(0xc81f1f, 0.6, 0, { polygonOffset: true, polygonOffsetFactor: -4 }));
  }
  // zone de réception NewGen (orange) + texte au sol
  const rc = L.reception;
  for (const [w, d, x, z] of [[rc.w, 0.35, 0, -rc.l / 2], [rc.w, 0.35, 0, rc.l / 2], [0.35, rc.l, -rc.w / 2, 0], [0.35, rc.l, rc.w / 2, 0]]) B.add(plane(w, d, rc.x + x, rc.z + z, 0.03), orange);
  for (let k = -4; k <= 4; k++) B.add(place(new THREE.PlaneGeometry(0.3, 2.2).rotateX(-Math.PI / 2), rc.x + k * 0.75, 0.029, rc.z - rc.l / 2 - 1.4, 0.6), orange);
  {
    const m = new THREE.MeshStandardMaterial({ map: T.textTexture('RÉCEPTION VIP', { w: 1024, h: 160, color: '#ff7a1a', font: '700 110px Bahnschrift, sans-serif' }), transparent: true, polygonOffset: true, polygonOffsetFactor: -4 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.25).rotateX(-Math.PI / 2), m); p.position.set(rc.x, 0.033, rc.z + rc.l / 2 + 1.3); root.add(p);
  }
  // parking « Arrivées VIP » (bleu) : remise du véhicule au client destinataire
  {
    const ar = L.arrivals, blue = mat(0x2f86ff, 0.5, 0, { polygonOffset: true, polygonOffsetFactor: -4 });
    for (const [w, d, x, z] of [[ar.w, 0.35, 0, -ar.l / 2], [ar.w, 0.35, 0, ar.l / 2], [0.35, ar.l, -ar.w / 2, 0], [0.35, ar.l, ar.w / 2, 0]]) B.add(plane(w, d, ar.x + x, ar.z + z, 0.03), blue);
    const m = new THREE.MeshStandardMaterial({ map: T.textTexture('ARRIVÉES VIP', { w: 1024, h: 160, color: '#2f86ff', font: '700 110px Bahnschrift, sans-serif' }), transparent: true, polygonOffset: true, polygonOffsetFactor: -4 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.25).rotateX(-Math.PI / 2), m); p.position.set(ar.x, 0.033, ar.z + ar.l / 2 + 1.3); root.add(p);
  }
  // voie de service + parking du siège
  const svcM = T.asphalt(4, 4); env.addWet(svcM);
  B.add(plane(46, 34, -32, -40, 0.014), svcM);
  for (let k = 0; k < 8; k++) B.add(plane(0.15, 5, -50 + k * 3.2, -52, 0.03), white);
  for (let k = 0; k < 8; k++) B.add(plane(0.15, 5, -50 + k * 3.2, -28, 0.03), white);

  // ---------- Balisage lumineux (instancié, s'allume la nuit) ----------
  const lightGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8);
  const mkLights = (pts, color, k) => {
    const m = emissive(color, 0); env.addNight(m, k);
    const im = new THREE.InstancedMesh(lightGeo, m, pts.length); const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.set(p[0], 0.18, p[1]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    root.add(im); return im;
  };
  const rwl = [], twl = [], thr = [];
  for (let x = -rw.len / 2; x <= rw.len / 2; x += 60) for (const s of [-1, 1]) rwl.push([x, rw.z + s * (rw.w / 2 + 2)]);
  for (let z = -rw.w / 2; z <= rw.w / 2; z += 3) { thr.push([-rw.len / 2 - 3, rw.z + z]); thr.push([rw.len / 2 + 3, rw.z + z]); }
  for (let x = -tw.len / 2; x <= tw.len / 2; x += 30) for (const s of [-1, 1]) twl.push([x, tw.z + s * (tw.w / 2 + 1)]);
  mkLights(rwl, 0xfff3d0, 6); mkLights(twl, 0x2f6dff, 6); mkLights(thr, 0x3cff6a, 5);

  // ---------- Bâtiments ----------
  const glassM = T.facadeMat('glass', 1, 1); env.addNight(glassM, 1.6);
  const officeM = T.facadeMat('office', 1, 1); env.addNight(officeM, 1.4);
  const darkM = mat(0x1d2127, 0.5, 0.4), steelM = mat(0x8c939b, 0.35, 0.8), roofM = mat(0x40454c, 0.85);
  const corrM = T.corrugated(1, 1, 0xd9dde2), corrBlue = T.corrugated(1, 1, 0x2a5aa0);
  const box = (m, w, h, d, x, y, z, uv = 0, ry = 0, col = true) => { B.add(place(boxGeo(w, h, d, uv), x, y, z, ry), m); if (col) phys.box(x, y, z, w / 2, h / 2, d / 2, ry); };

  // Siège NewGen VIP Logistics : volume vitré + socle sombre + auvent
  const hq = L.hq;
  box(glassM, hq.w, 10, hq.d, hq.x, 5.6, hq.z, 3.4);
  box(darkM, hq.w + 0.6, 0.6, hq.d + 0.6, hq.x, 0.3, hq.z);
  box(darkM, hq.w + 1.2, 0.8, hq.d + 1.2, hq.x, 11, hq.z, 0, 0, false);
  B.add(place(boxGeo(12, 0.35, 6), hq.x + 9, 3.6, hq.z + hq.d / 2 + 3), darkM); // auvent d'entrée
  for (const sx of [-5.5, 5.5]) box(steelM, 0.25, 3.4, 0.25, hq.x + 9 + sx, 1.7, hq.z + hq.d / 2 + 5.6);
  addSign(root, 'NEWGEN', 'VIP LOGISTICS', hq.x, 12.9, hq.z + hq.d / 2 + 0.7, 16, 4, env, 0);
  // borne des contrats (écran qui brille)
  const kk = L.kiosk;
  box(darkM, 0.8, 1.6, 0.5, kk.x, 0.8, kk.z);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.9), new THREE.MeshStandardMaterial({ map: kioskTexture(), emissive: 0xffffff, emissiveMap: kioskTexture(), emissiveIntensity: 0.9 }));
  scr.position.set(kk.x, 1.15, kk.z + 0.26); root.add(scr);

  // Terminal cargo
  box(corrM, 112, 15, 34, -150, 7.5, -85, 6);
  box(corrBlue, 112.4, 2.2, 34.4, -150, 15.6, -85, 6, 0, false);
  box(roofM, 113, 0.4, 35, -150, 16.8, -85, 0, 0, false);
  for (let k = 0; k < 7; k++) { // portes sectionnelles côté aire
    const x = -200 + k * 16;
    B.add(place(boxGeo(9, 7, 0.3, 1.2), x, 3.5, -102.1), mat(0xb9bec4, 0.5, 0.6));
    B.add(place(boxGeo(9.8, 0.5, 0.6), x, 7.2, -102.2), darkM);
  }
  addSign(root, 'NEWGEN CARGO', 'TERMINAL INTERNATIONAL', -150, 13, -102.6, 30, 6, env, Math.PI);
  // Stockage voitures : auvent sur poteaux
  for (let i = 0; i < 4; i++) for (const z of [-104, -92]) box(steelM, 0.3, 4.2, 0.3, -88 + i * 12, 2.1, z);
  box(mat(0x2a2f36, 0.6, 0.3), 40, 0.4, 15, -70, 4.4, -98, 0, 0, false);
  for (let k = 0; k < 7; k++) B.add(plane(0.15, 5.5, -88 + k * 5, -98, 0.03), white);
  ctx.storageSlots = [[-84, -98], [-79, -98], [-69, -98], [-59, -98]];

  // Hangars en arche (ouverts vers l'est)
  for (const z of [-170, -250]) buildHangar(root, B, phys, -330, z, env);
  // Tour de contrôle
  box(mat(0xd9dcdf, 0.6), 7, 34, 7, -265, 17, -60, 0);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 6, 5, 10), new THREE.MeshStandardMaterial({ color: 0x1b3346, roughness: 0.1, metalness: 0.7, emissive: 0x5fa8ff, emissiveIntensity: 0 }));
  cab.position.set(-265, 36.5, -60); root.add(cab); env.addNight(cab.material, 0.6);
  box(darkM, 16, 1, 16, -265, 39.5, -60, 0, 0, false);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), emissive(0xff2020, 0)); beacon.position.set(-265, 41.2, -60); root.add(beacon); env.addNight(beacon.material, 8);
  ctx.beacons = [beacon];
  // Bureaux administratifs
  box(officeM, 40, 9, 14, -230, 4.5, -40, 3.2);
  box(roofM, 41, 0.5, 15, -230, 9.2, -40, 0, 0, false);
  addSign(root, 'ADMINISTRATION', 'AÉROPORT NEWGEN INTERNATIONAL', -230, 7.2, -32.9, 18, 3.4, env, 0);
  // Parking camions (marquage + bureau de quai)
  B.add(plane(80, 34, 150, -60, 0.014), svcM);
  for (let k = 0; k < 9; k++) B.add(plane(0.2, 22, 115 + k * 9, -60, 0.03), white);
  box(corrM, 14, 4, 8, 205, 2, -50, 3);

  // Mâts d'éclairage de l'aire (projecteurs réels près du poste principal)
  const headM = emissive(0xfff0d0, 0); env.addNight(headM, 5);
  for (const [x, z] of [[20, -112], [125, -112], [-80, -200], [125, -300], [20, -300], [240, -200]]) {
    B.add(place(new THREE.CylinderGeometry(0.25, 0.4, 26, 8), x, 13, z), steelM); phys.cyl(x, 13, z, 13, 0.4);
    B.add(place(boxGeo(4, 0.7, 1.2), x, 26, z), headM);
  }
  for (const [x, z] of [[20, -112], [125, -112]]) {
    const sl = new THREE.SpotLight(0xfff1d8, 0, 120, 0.9, 0.6, 1.2); sl.position.set(x, 25.5, z); sl.target.position.set(70, 0, -160);
    root.add(sl); root.add(sl.target); env.addNightLight(sl, 2500);
  }
  // ---------- Clôture + portail ----------
  const fz = L.fence;
  const fenceM = new THREE.MeshStandardMaterial({ map: fenceTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.6 });
  const fence = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), yaw = Math.atan2(x2 - x1, z2 - z1);
    const g = new THREE.PlaneGeometry(len, 2.6); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * len / 3);
    B.add(place(g, (x1 + x2) / 2, 1.3, (z1 + z2) / 2, yaw + Math.PI / 2), fenceM);
    phys.box((x1 + x2) / 2, 1.3, (z1 + z2) / 2, 0.08, 1.3, len / 2, yaw);
  };
  fence(fz.x0, fz.z1, -9, fz.z1); fence(9, fz.z1, fz.x1, fz.z1);
  fence(fz.x0, fz.z0, fz.x1, fz.z0); fence(fz.x0, fz.z0, fz.x0, fz.z1); fence(fz.x1, fz.z0, fz.x1, fz.z1);
  // poste de garde + barrière levée
  box(mat(0xe6e6e6, 0.6), 3, 3, 3, 12, 1.5, -17);
  box(darkM, 4, 0.3, 4, 12, 3.15, -17, 0, 0, false);
  const bar = new THREE.Mesh(boxGeo(0.15, 7, 0.15), mat(0xd23a2a, 0.5)); bar.position.set(8.5, 4.6, -21); bar.rotation.z = 0.12; root.add(bar);
  addSign(root, 'AÉROPORT NEWGEN', 'ZONE CARGO · ACCÈS CONTRÔLÉ', 0, 6.2, -21, 12, 2.4, env, 0, true);

  B.build(root);
  // Le siège et quelques bâtiments ne projettent pas d'ombre sur eux-mêmes inutilement : ok tel quel.
  return root;
}

function buildHangar(root, B, phys, x, z, env) {
  const w = 64, d = 70, r = w / 2;
  const shell = new THREE.CylinderGeometry(r, r, d, 24, 1, true, 0, Math.PI);
  shell.rotateZ(Math.PI / 2); // demi-cylindre couché : axe selon X, arche vers le haut
  const m = T.corrugated(8, 6, 0xc7ccd2); m.side = THREE.DoubleSide;
  B.add(place(shell, x, 0, z), m);
  const back = new THREE.CircleGeometry(r, 24, 0, Math.PI); B.add(place(back, x - d / 2, 0, z, Math.PI / 2), m);
  phys.box(x, r * 0.6, z - r + 0.5, d / 2, r * 0.6, 0.5); phys.box(x, r * 0.6, z + r - 0.5, d / 2, r * 0.6, 0.5); phys.box(x - d / 2, r * 0.5, z, 0.5, r * 0.5, r);
  const floor = T.concrete(4, 4, 0xbfc3c8); B.add(plane(d, w, x, z, 0.02), floor);
  const lampM = emissive(0xe8f0ff, 1.2);
  for (let k = -2; k <= 2; k++) B.add(place(boxGeo(1.2, 0.2, 20), x + k * 12, r - 3, z), lampM);
}

export function addSign(root, title, sub, x, y, z, w, h, env, ry = 0, both = false) {
  const t = T.textTexture(title, { w: 1024, h: 256, bg: 'rgba(8,10,14,0.92)', font: '700 104px Bahnschrift, sans-serif', sub, logo: true });
  const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25, roughness: 0.4 });
  env.addNight(m, 1.1);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m); p.position.set(x, y, z); p.rotation.y = ry; root.add(p);
  if (both) { const p2 = p.clone(); p2.rotation.y = ry + Math.PI; p2.position.z -= 0.05; root.add(p2); }
  return p;
}
function fenceTexture() {
  return T.tex(T.canvas(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#b8bec5'; g.lineWidth = 2;
    for (let i = -w; i < w * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
    g.fillStyle = '#7d848c'; g.fillRect(0, 0, 6, h); g.fillRect(0, 0, w, 5);
  }), 1, 1);
}
let kioskTex;
function kioskTexture() {
  return kioskTex || (kioskTex = T.tex(T.canvas(128, 192, (g, w, h) => {
    g.fillStyle = '#081220'; g.fillRect(0, 0, w, h); T.drawLogo(g, 34, 18, 60);
    g.fillStyle = '#fff'; g.font = '700 15px Bahnschrift, sans-serif'; g.textAlign = 'center'; g.fillText('CONTRATS', w / 2, 104);
    g.fillStyle = '#7db6ff'; g.font = '11px Segoe UI'; g.fillText('Appuyez sur E', w / 2, 126);
    g.fillStyle = '#ff7a1a'; g.fillRect(24, 150, w - 48, 4);
  })));
}
