// Avion cargo gros-porteur (modèle procédural provisoire, inspiré des cargos à nez basculant).
// Porte avant qui se relève, rampe qui sort puis s'abaisse, soute praticable (collisions réelles),
// emplacement marqué, sangles d'arrimage. Corps cinématique Rapier : l'avion peut rouler et décoller.
import * as THREE from 'three';
import { R } from '../core/physics.js';
import { loadGLB } from '../core/assets.js';
import { boxGeo, place } from './builder.js';
import * as T from '../core/textures.js';

const FLOOR = 4.2, RAD = 3.3, CY = 5.6, HOLD0 = -9, HOLD1 = -56, RAMP_LEN = 24;
export const PLANE_DIMS = { FLOOR, HOLD0, HOLD1, RAMP_LEN, slot: { x: 0, z0: -13.5, z1: -20.5, w: 3.4 } };
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export class CargoPlane {
  constructor(ctx, { x, z, yaw = 0, livery = 'newgen', lite = false, name = 'Boeing 747-8F (modèle provisoire)' }) {
    this.ctx = ctx; this.lite = lite; this.name = name;
    this.group = new THREE.Group(); this.group.position.set(x, 0, z); this.group.rotation.y = yaw;
    ctx.scene.add(this.group);
    this.doorT = 0; this.rampT = 0; this.doorTarget = 0; this.rampTarget = 0; this.anim = null;
    this.straps = []; this.strapT = 0;
    this.build(livery);
    if (!lite) this.buildPhysics();
    this.applyDoor(); this.applyRamp();
  }

  build(livery) {
    const g = this.group;
    const white = new THREE.MeshPhysicalMaterial({ color: 0xf4f5f7, roughness: 0.32, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const belly = new THREE.MeshStandardMaterial({ color: livery === 'newgen' ? 0x1a1f26 : 0x9aa1aa, roughness: 0.4, metalness: 0.4 });
    const blue = new THREE.MeshStandardMaterial({ color: livery === 'newgen' ? 0x2f86ff : 0xc0202a, roughness: 0.35, metalness: 0.2 });
    const orange = new THREE.MeshStandardMaterial({ color: livery === 'newgen' ? 0xff7a1a : 0xeeeeee, roughness: 0.35 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xb4bac2, roughness: 0.25, metalness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.6, metalness: 0.3 });
    const tire = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
    this.mats = { white, dark };
    const add = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };

    // Fuselage principal (creux, ouvert à l'avant pour la porte)
    const fus = new THREE.CylinderGeometry(RAD, RAD, HOLD0 - HOLD1, 40, 1, true); fus.rotateX(Math.PI / 2); fus.translate(0, CY, (HOLD0 + HOLD1) / 2);
    add(fus, white).material.side = THREE.DoubleSide;
    // ventre sombre (demi-coque inférieure légèrement plus large)
    const bel = new THREE.CylinderGeometry(RAD + 0.02, RAD + 0.02, HOLD0 - HOLD1, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76); bel.rotateX(Math.PI / 2); bel.translate(0, CY, (HOLD0 + HOLD1) / 2);
    add(bel, belly);
    // liserés
    for (const s of [-1, 1]) {
      add(place(boxGeo(0.06, 0.32, HOLD0 - HOLD1 + 8), s * (RAD - 0.12), CY + 0.95, (HOLD0 + HOLD1) / 2 - 4, 0, 0, s * 0.3), blue, false);
      add(place(boxGeo(0.06, 0.1, HOLD0 - HOLD1 + 8), s * (RAD - 0.2), CY + 0.62, (HOLD0 + HOLD1) / 2 - 4, 0, 0, s * 0.2), orange, false);
      // titre
      const tm = new THREE.MeshStandardMaterial({ map: T.textTexture(livery === 'newgen' ? 'NEWGEN CARGO' : 'AEROFRET', { w: 1024, h: 160, color: livery === 'newgen' ? '#1b2533' : '#b01a22', font: '700 120px Bahnschrift, sans-serif' }), transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
      const t = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), tm); t.name = 'title'; t.userData.side = s; t.position.set(s * (RAD + 0.01), CY + 1.9, -24); t.rotation.y = s * Math.PI / 2; t.rotation.z = 0; g.add(t);
      t.rotation.set(0, s * Math.PI / 2, 0); t.scale.x = 1; t.lookAt(t.position.x + s, t.position.y, t.position.z); t.rotateZ(0);
    }
    // Pont supérieur (bosse caractéristique) + cockpit
    const hump = new THREE.CapsuleGeometry(1.9, 18, 6, 20); hump.rotateX(Math.PI / 2); hump.scale(1, 0.75, 1); hump.translate(0, CY + 2.35, -19);
    add(hump, white);
    const cockpit = add(new THREE.SphereGeometry(1.92, 24, 14), white); cockpit.scale.set(1, 0.74, 2.0); cockpit.position.set(0, CY + 2.35, -10.6);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 1.2), new THREE.MeshStandardMaterial({ color: 0x0b1118, roughness: 0.05, metalness: 0.8 }));
    win.position.set(0, CY + 3.05, -7.9); win.rotation.x = 0.55; g.add(win);
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.22), win.material); w.position.set(s * 1.86, CY + 2.75, -13 - k * 1.3); g.add(w); }

    // Porte avant (cône de nez creux) articulée en haut
    this.noseHinge = new THREE.Group(); this.noseHinge.position.set(0, CY + RAD - 0.5, HOLD0 + 0.3); g.add(this.noseHinge);
    const prof = [[0.0, 0], [1.2, 0.35], [2.0, 1.1], [2.65, 2.4], [3.05, 4.0], [3.25, 6.0], [3.3, 9.0]].map(([r, a]) => new THREE.Vector2(r, a));
    const noseG = new THREE.LatheGeometry(prof, 40); noseG.rotateX(-Math.PI / 2); // axe vers -Z, pointe en z=0
    noseG.translate(0, CY - 0.55, 0); // pointe légèrement basse
    const nose = new THREE.Mesh(noseG, white); nose.material = white.clone(); nose.material.side = THREE.DoubleSide; nose.castShadow = true;
    nose.position.set(0, -(CY + RAD - 0.5), -(HOLD0 + 0.3)); this.noseHinge.add(nose);
    const noseBelly = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), belly); noseBelly.position.set(0, CY - 0.55 - (CY + RAD - 0.5), 0.1 - (HOLD0 + 0.3)); this.noseHinge.add(noseBelly);
    // cadre de porte (anneau sombre)
    const frame = new THREE.Mesh(new THREE.TorusGeometry(RAD - 0.05, 0.12, 8, 40), dark); frame.position.set(0, CY, HOLD0); frame.name = 'frame'; g.add(frame);

    // Ailes basses en flèche
    const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.lineTo(31, -22); wingShape.lineTo(31, -26.5); wingShape.lineTo(0, -15); wingShape.closePath();
    for (const s of [-1, 1]) {
      const wg = new THREE.ExtrudeGeometry(wingShape, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 2 });
      wg.rotateX(Math.PI / 2); if (s < 0) wg.scale(-1, 1, 1);
      const w = add(wg, white); w.position.set(s * 2.4, 3.65, -20); w.rotation.z = s * 0.05;
      if (s < 0) w.material = white.clone(), w.material.side = THREE.DoubleSide;
      // winglet
      const wl = add(place(boxGeo(0.25, 3.4, 3.4), s * 33.3, 5.2, -43.5, 0, -0.3, s * 0.25), white);
      // réacteurs
      for (const span of [10.5, 19.5]) {
        const ez = -20 - span * 0.71 + 3.2, ex = s * (2.4 + span);
        const nac = add(new THREE.CylinderGeometry(1.45, 1.25, 6.4, 24, 1, true).rotateX(Math.PI / 2), white); nac.position.set(ex, 2.15, ez); nac.material = white.clone(); nac.material.side = THREE.DoubleSide;
        const fan = add(new THREE.CircleGeometry(1.4, 24), dark); fan.position.set(ex, 2.15, ez + 3.1);
        const spinner = add(new THREE.ConeGeometry(0.42, 0.9, 16).rotateX(Math.PI / 2), metal); spinner.position.set(ex, 2.15, ez + 3.3);
        const ring = add(new THREE.TorusGeometry(1.45, 0.12, 8, 24), metal); ring.position.set(ex, 2.15, ez + 3.2);
        const core = add(new THREE.CylinderGeometry(0.85, 0.55, 2.6, 16).rotateX(Math.PI / 2), metal); core.position.set(ex, 2.15, ez - 4.1);
        add(place(boxGeo(0.4, 1.4, 5), ex, 3.3, ez - 0.5), white);
        (this.fans || (this.fans = [])).push(spinner);
      }
    }
    // Cône arrière + dérive + empennage
    const tail = new THREE.CylinderGeometry(0.9, RAD, 16, 32, 1, true); tail.rotateX(Math.PI / 2); tail.translate(0, 0, 0);
    const tailM = add(tail, white); tailM.position.set(0, CY + 1.0, HOLD1 - 8); tailM.rotation.x = -0.08; tailM.material = white.clone(); tailM.material.side = THREE.DoubleSide;
    const bulk = add(new THREE.CircleGeometry(RAD, 32), white); bulk.position.set(0, CY, HOLD1); bulk.rotation.y = Math.PI;
    const finS = new THREE.Shape(); finS.moveTo(0, 0); finS.lineTo(-10, 12.5); finS.lineTo(-14.5, 12.5); finS.lineTo(-12.5, 0); finS.closePath();
    const finG = new THREE.ExtrudeGeometry(finS, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 1 }); finG.rotateY(-Math.PI / 2); finG.translate(0.25, 0, 0);
    const finTex = this.finTexture(livery);
    const finM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: finTex, roughness: 0.35, metalness: 0.1 });
    const fin = add(finG, finM); fin.position.set(0, CY + 2.4, HOLD1 - 2);
    // UV de la dérive : projection latérale
    { const p = finG.attributes.position, uv = finG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (-p.getZ(i)) / 14.5, p.getY(i) / 12.5); uv.needsUpdate = true; }
    const stabS = new THREE.Shape(); stabS.moveTo(0, 0); stabS.lineTo(11, -6.5); stabS.lineTo(11, -9); stabS.lineTo(0, -7); stabS.closePath();
    for (const s of [-1, 1]) { const sg = new THREE.ExtrudeGeometry(stabS, { depth: 0.35, bevelEnabled: false }); sg.rotateX(Math.PI / 2); if (s < 0) sg.scale(-1, 1, 1); const st = add(sg, white); st.position.set(s * 1.0, CY + 1.9, HOLD1 - 5.5); st.material = white.clone(); st.material.side = THREE.DoubleSide; }

    // Trains d'atterrissage
    this.gear = new THREE.Group(); g.add(this.gear);
    const wheel = (x, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.45, 18).rotateZ(Math.PI / 2), tire); w.position.set(x, 0.62, z); w.castShadow = true; this.gear.add(w); };
    const strut = (x, z, h) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, h, 8), metal); s.position.set(x, 0.62 + h / 2, z); this.gear.add(s); };
    for (const s of [-1, 1]) wheel(s * 0.35, -4.2); strut(0, -4.2, CY - RAD - 0.6);
    for (const gx of [-4.8, -1.7, 1.7, 4.8]) for (const gz of [-27.5, -29.3]) { wheel(gx - 0.35, gz); wheel(gx + 0.35, gz); }
    for (const gx of [-4.8, -1.7, 1.7, 4.8]) strut(gx, -28.4, 2.2);

    // Feux de navigation / anticollision
    const red = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2020, emissiveIntensity: 4 });
    const green = new THREE.MeshStandardMaterial({ color: 0x002200, emissive: 0x20ff40, emissiveIntensity: 4 });
    this.strobe = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 0 });
    const navL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), red); navL.position.set(-33.4, 3.8, -46.5); g.add(navL);
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), green); navR.position.set(33.4, 3.8, -46.5); g.add(navR);
    this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1010, emissiveIntensity: 0 }));
    this.beacon.position.set(0, CY + RAD + 0.15, -30); g.add(this.beacon);

    this.navs = [navL, navR];
    // pièces extérieures procédurales (remplacées par le vrai modèle 3D dès qu'il est chargé)
    this.exterior = g.children.filter(c => c !== this.noseHinge && c !== this.gear && c !== this.beacon && c !== navL && c !== navR && c.name !== 'frame' && c.name !== 'title');
    CargoPlane.loadModel().then(m => { if (m) this.useModel(m); });
    if (this.lite) return;
    // ---------- Intérieur de la soute ----------
    const innerM = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.75, metalness: 0.2, side: THREE.BackSide });
    const inner = new THREE.CylinderGeometry(RAD - 0.12, RAD - 0.12, HOLD0 - HOLD1, 32, 1, true); inner.rotateX(Math.PI / 2); inner.translate(0, CY, (HOLD0 + HOLD1) / 2);
    const innerMesh = new THREE.Mesh(inner, innerM); innerMesh.receiveShadow = true; g.add(innerMesh);
    for (let z = HOLD0 - 2; z > HOLD1; z -= 2.5) { const rib = new THREE.Mesh(new THREE.TorusGeometry(RAD - 0.18, 0.07, 6, 32, Math.PI * 1.25), new THREE.MeshStandardMaterial({ color: 0x8d949c, metalness: 0.6, roughness: 0.4 })); rib.position.set(0, CY, z); rib.rotation.z = -Math.PI * 0.125 + Math.PI / 2 - Math.PI * 0.5; rib.rotation.z = Math.PI * -0.125; g.add(rib); }
    // plancher à rouleaux
    const floorTex = T.tex(T.canvas(256, 256, (c, w, h) => {
      c.fillStyle = '#5a6068'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3c4148'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 3);
      c.fillStyle = '#8a9099'; for (const x of [40, 90, 166, 216]) for (let y = 6; y < h; y += 16) c.fillRect(x - 6, y, 12, 6);
    }), 1, 8);
    const floor = new THREE.Mesh(boxGeo(5.6, 0.2, HOLD0 - HOLD1), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7, metalness: 0.5 }));
    floor.position.set(0, FLOOR - 0.1, (HOLD0 + HOLD1) / 2); floor.receiveShadow = true; g.add(floor);
    // emplacement marqué (orange) + anneaux d'arrimage
    const sl = PLANE_DIMS.slot, om = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff7a1a, emissiveIntensity: 0.25 });
    for (const [w, d, x, z] of [[sl.w, 0.12, 0, sl.z0], [sl.w, 0.12, 0, sl.z1], [0.12, sl.z0 - sl.z1, -sl.w / 2, (sl.z0 + sl.z1) / 2], [0.12, sl.z0 - sl.z1, sl.w / 2, (sl.z0 + sl.z1) / 2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), om); m.position.set(x, FLOOR + 0.012, z); g.add(m);
    }
    // éclairage de soute
    this.holdLightMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xeaf2ff, emissiveIntensity: 0 });
    const strip = new THREE.Mesh(boxGeo(0.35, 0.06, HOLD0 - HOLD1 - 2), this.holdLightMat); strip.position.set(0, CY + RAD - 0.25, (HOLD0 + HOLD1) / 2); g.add(strip);
    this.holdLight = new THREE.PointLight(0xeaf2ff, 0, 30, 1.4); this.holdLight.position.set(0, CY + 2, -18); g.add(this.holdLight);
    this.holdLight2 = new THREE.PointLight(0xeaf2ff, 0, 30, 1.4); this.holdLight2.position.set(0, CY + 2, -38); g.add(this.holdLight2);

    // Rampe de chargement télescopique (bandes jaunes/noires)
    this.ramp = new THREE.Group(); this.ramp.position.set(0, FLOOR, HOLD0); g.add(this.ramp);
    const rampTex = T.tex(T.canvas(256, 512, (c, w, h) => {
      c.fillStyle = '#4b5057'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3a3e44'; for (let y = 0; y < h; y += 12) c.fillRect(20, y, w - 40, 4);
      for (let y = 0; y < h; y += 32) { c.fillStyle = '#f2c21b'; c.fillRect(0, y, 18, 16); c.fillRect(w - 18, y, 18, 16); c.fillStyle = '#111'; c.fillRect(0, y + 16, 18, 16); c.fillRect(w - 18, y + 16, 18, 16); }
    }), 1, 4);
    const rampM = new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.6, metalness: 0.6 });
    const deck = new THREE.Mesh(boxGeo(3.8, 0.2, RAMP_LEN).translate(0, -0.1, RAMP_LEN / 2), rampM); deck.castShadow = true; deck.receiveShadow = true; this.ramp.add(deck);
    for (const s of [-1, 1]) { const rail = new THREE.Mesh(boxGeo(0.12, 0.35, RAMP_LEN).translate(s * 1.96, 0.08, RAMP_LEN / 2), metal); this.ramp.add(rail); }
    const lip = new THREE.Mesh(boxGeo(3.8, 0.08, 1.2).translate(0, -0.16, RAMP_LEN + 0.5), rampM); this.ramp.add(lip);
    this.rampAngle = Math.asin((FLOOR - 0.05) / RAMP_LEN);

    // Panneau de commande au sol (près du nez, côté droit)
    const panel = new THREE.Group(); panel.position.set(5.5, 0, 6); g.add(panel);
    const ped = new THREE.Mesh(boxGeo(0.7, 1.3, 0.5), new THREE.MeshStandardMaterial({ color: 0xf2c21b, roughness: 0.5 })); ped.position.y = 0.65; panel.add(ped);
    this.panelScreen = new THREE.MeshStandardMaterial({ color: 0x050a10, emissive: 0x2f86ff, emissiveIntensity: 1.2 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), this.panelScreen); scr.position.set(0, 1.18, 0.26); scr.rotation.x = -0.4; panel.add(scr);
    this.panel = panel;
    // sangles (cachées tant que l'arrimage n'est pas fait)
    const strapM = new THREE.MeshStandardMaterial({ color: 0xf2c21b, roughness: 0.7 });
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const s = new THREE.Mesh(boxGeo(0.06, 1, 0.07).translate(0, 0.5, 0), strapM); s.visible = false; g.add(s);
      const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12), metal); ringM.rotation.x = Math.PI / 2; ringM.visible = false; g.add(ringM);
      this.straps.push({ mesh: s, ring: ringM, sx, sz });
    }
  }

  finTexture(livery) {
    return T.tex(T.canvas(512, 512, (c, w, h) => {
      const gr = c.createLinearGradient(0, h, w, 0);
      if (livery === 'newgen') { gr.addColorStop(0, '#0d1520'); gr.addColorStop(1, '#1d3f73'); } else { gr.addColorStop(0, '#d9dde2'); gr.addColorStop(1, '#f4f4f4'); }
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = livery === 'newgen' ? '#ff7a1a' : '#b01a22'; c.fillRect(0, h * 0.86, w, 14);
      if (livery === 'newgen') { c.save(); c.translate(w, 0); c.scale(-1, 1); T.drawLogo(c, w * 0.25, h * 0.32, 240); c.restore(); }
      else { c.fillStyle = '#b01a22'; c.font = '700 120px Bahnschrift'; c.textAlign = 'center'; c.fillText('AF', w * 0.6, h * 0.62); }
    }), 1, 1);
  }

  // ---------- Vrai modèle 3D (CC0, mint.gg) : extérieur, nez qui s'ouvre, train qui se rentre ----------
  static loadModel() { return CargoPlane._m || (CargoPlane._m = loadGLB('assets/models/jumbo_airliner.glb').catch(e => { console.warn('[AVL] modèle avion indisponible', e); return null; })); }
  useModel(gltf) {
    const g = this.group, src = gltf.scene.clone(true);
    // échelle : longueur 72 m (nez en z = +0,3), fuselage de rayon 3,5 m centré au-dessus de la soute
    const SX = 30, SZ = 37.8;
    src.scale.set(SX, SX, SZ); src.position.set(0, 0.334 * SX, 0.3 - 0.948 * SZ);
    const holder = new THREE.Group(); holder.add(src); holder.updateMatrixWorld(true);
    const hingeY = CY + RAD - 0.5, cutZ = HOLD0 + 0.3;
    const noseParts = [], gearParts = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const meshes = []; src.traverse(o => { if (o.isMesh) meshes.push(o); });
    const out = new THREE.Group();
    for (const m of meshes) {
      const geo = m.geometry, pos = geo.attributes.position, idx = geo.index ? geo.index.array : null, n = idx ? idx.length : pos.count;
      const nose = [], gear = [], keep = [];
      for (let t = 0; t < n; t += 3) {
        const i0 = idx ? idx[t] : t, i1 = idx ? idx[t + 1] : t + 1, i2 = idx ? idx[t + 2] : t + 2;
        a.fromBufferAttribute(pos, i0).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, i1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, i2).applyMatrix4(m.matrixWorld);
        const zmin = Math.min(a.z, b.z, c.z), ymax = Math.max(a.y, b.y, c.y), ymin = Math.min(a.y, b.y, c.y), xmax = Math.max(Math.abs(a.x), Math.abs(b.x), Math.abs(c.x));
        if (ymax < 2.6 && xmax < 7) gear.push(i0, i1, i2);                       // train d'atterrissage
        else if (zmin > cutZ && ymax < hingeY + 0.05 && ymin > 2.0) nose.push(i0, i1, i2); // porte de nez (sous la charnière)
        else keep.push(i0, i1, i2);
      }
      const mk = list => { const ng = new THREE.BufferGeometry(); for (const k in geo.attributes) ng.setAttribute(k, geo.attributes[k]); ng.setIndex(list); ng.computeBoundingSphere(); return ng; };
      const mat = m.material.clone(); mat.side = THREE.DoubleSide;
      const put = (list, parent) => { if (!list.length) return; const mm = new THREE.Mesh(mk(list), mat); mm.castShadow = true; mm.receiveShadow = true; mm.matrixAutoUpdate = true; m.matrixWorld.decompose(mm.position, mm.quaternion, mm.scale); parent.add(mm); return mm; };
      put(keep, out); const nm = put(nose, out); const gm = put(gear, out);
      if (nm) noseParts.push(nm); if (gm) gearParts.push(gm);
    }
    // remplace l'extérieur procédural
    for (const o of this.exterior) o.visible = false;
    for (const o of [...this.noseHinge.children]) o.visible = false;
    for (const o of [...this.gear.children]) o.visible = false;
    g.add(out); out.updateMatrixWorld(true);
    for (const nm of noseParts) this.noseHinge.attach(nm);
    for (const gm of gearParts) this.gear.attach(gm);
    // titres « NEWGEN CARGO » plaqués sur le nouveau fuselage
    g.children.filter(o => o.name === 'title').forEach(t => { t.position.x = t.userData.side * 3.46; t.position.y = CY + 1.6; });
    this.navs.forEach(nv => { nv.position.x = Math.sign(nv.position.x) * 28.3; nv.position.y = 4.6; nv.position.z = -44; });
    this.realModel = out; this.name = this.name.replace(' (modèle provisoire)', '');
  }

  // ---------- Physique (corps cinématique : l'avion peut bouger) ----------
  buildPhysics() {
    const w = this.ctx.phys.world, g = this.group;
    const q = new THREE.Quaternion().setFromEuler(g.rotation);
    this.body = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(g.position.x, 0, g.position.z).setRotation(q));
    const cub = (hx, hy, hz, x, y, z) => w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(1.0), this.body);
    const L = HOLD0 - HOLD1;
    cub(2.95, (FLOOR - (CY - RAD)) / 2, L / 2, 0, (FLOOR + CY - RAD) / 2, (HOLD0 + HOLD1) / 2);   // plancher + ventre
    cub(0.2, 2.6, L / 2, -3.05, FLOOR + 2.6, (HOLD0 + HOLD1) / 2);                                  // parois
    cub(0.2, 2.6, L / 2, 3.05, FLOOR + 2.6, (HOLD0 + HOLD1) / 2);
    cub(3.2, RAD, 0.3, 0, CY, HOLD1 - 0.3);                                                        // cloison arrière
    cub(3.2, 0.3, L / 2, 0, CY + RAD - 0.35, (HOLD0 + HOLD1) / 2);                                  // plafond
    cub(2.0, RAD * 0.8, 7, 0, CY + 0.5, HOLD1 - 8);                                                 // cône arrière
    this.doorCol = cub(3.1, RAD, 4.4, 0, CY, HOLD0 + 4.4);                                          // nez fermé
    for (const s of [-1, 1]) for (const span of [10.5, 19.5]) cub(1.45, 1.45, 3.6, s * (2.4 + span), 2.15, -20 - span * 0.71 + 2.6); // réacteurs
    for (const gx of [-4.8, -1.7, 1.7, 4.8]) cub(0.75, 1.3, 1.6, gx, 1.3, -28.4);                 // trains principaux
    cub(0.5, 1.2, 0.6, 0, 1.2, -4.2);                                                             // train avant
    this.rampCol = w.createCollider(R.ColliderDesc.cuboid(1.9, 0.12, RAMP_LEN / 2 + 0.5).setFriction(1.2), this.body); this.rampCol.setEnabled(false);
  }

  // ---------- Animations porte / rampe ----------
  applyDoor() {
    this.noseHinge.rotation.x = -1.32 * ease(this.doorT);
    if (this.doorCol) this.doorCol.setEnabled(this.doorT < 0.98);
  }
  applyRamp() {
    if (!this.ramp) return;
    const t = this.rampT, slide = ease(Math.min(1, t * 2)), tilt = ease(Math.max(0, t * 2 - 1));
    this.ramp.position.z = HOLD0 - RAMP_LEN * (1 - slide) - 0.3 * (1 - slide);
    this.ramp.position.y = FLOOR + 0.05 * (1 - slide);
    this.ramp.rotation.x = this.rampAngle * tilt;
    this.ramp.visible = t > 0.001 || this.doorT > 0.5;
    if (this.rampCol) {
      const on = t > 0.999; this.rampCol.setEnabled(on);
      if (on) {
        const a = this.rampAngle, half = RAMP_LEN / 2 + 0.5;
        // centre du pavé : le long de la rampe, 0.12 sous la surface
        const cy = FLOOR - Math.sin(a) * half - Math.cos(a) * 0.12, cz = HOLD0 + Math.cos(a) * half - Math.sin(a) * 0.12;
        this.rampCol.setTranslationWrtParent({ x: 0, y: cy, z: cz });
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
        this.rampCol.setRotationWrtParent(q);
      }
    }
  }
  // séquence : 'open' (porte puis rampe) / 'close' (rampe puis porte). Renvoie une promesse.
  operate(open, audio) {
    return new Promise(res => {
      this.anim = { open, phase: 0, res };
      audio?.hydraulic(open ? 4.2 : 4.6);
      this.panelScreen.emissive.set(0xff7a1a);
    });
  }
  get isOpen() { return this.doorT >= 1 && this.rampT >= 1; }
  get isClosed() { return this.doorT <= 0 && this.rampT <= 0; }

  // ---------- Arrimage : les sangles relient le véhicule au plancher ----------
  showStraps(car, progress) {
    if (!car) { this.straps.forEach(s => { s.mesh.visible = s.ring.visible = false; }); return; }
    const inv = this.group.matrixWorld.clone().invert(), v = new THREE.Vector3();
    this.straps.forEach((s, i) => {
      const k = Math.max(0, Math.min(1, progress * 4 - i));
      s.mesh.visible = s.ring.visible = k > 0;
      if (!s.mesh.visible) return;
      const w = car.wheelWorld(i); v.copy(w).applyMatrix4(inv);
      const anchor = new THREE.Vector3(v.x + s.sx * 0.9, FLOOR + 0.02, v.z + s.sz * 0.9);
      s.ring.position.copy(anchor);
      const top = new THREE.Vector3(v.x, v.y + 0.15, v.z);
      const d = top.clone().sub(anchor), len = d.length() * k;
      s.mesh.position.copy(anchor); s.mesh.scale.set(1, len, 1);
      s.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    });
  }

  worldPoint(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.group.matrixWorld); }
  toLocal(p) { return p.clone().applyMatrix4(this.group.matrixWorld.clone().invert()); }
  panelWorld() { return this.worldPoint(5.5, 0, 6); }

  // Déplacement (roulage / décollage) : pos monde + cap + tangage
  setPose(x, y, z, yaw, pitch = 0, moving = false) {
    this.group.position.set(x, y, z); this.group.rotation.set(pitch, yaw, 0, 'YXZ');
    if (this.body) {
      const q = new THREE.Quaternion().setFromEuler(this.group.rotation);
      // À l'arrêt : corps FIXE (le contrôleur du personnage de Rapier reste bloqué sur un plancher cinématique) ;
      // il ne devient cinématique que pendant le roulage / décollage (moving = true).
      const want = moving ? R.RigidBodyType.KinematicPositionBased : R.RigidBodyType.Fixed;
      if (this.body.bodyType() !== want) this.body.setBodyType(want, true);
      if (moving) { this.body.setNextKinematicTranslation({ x, y, z }); this.body.setNextKinematicRotation(q); }
      else { this.body.setTranslation({ x, y, z }, true); this.body.setRotation(q, true); }
    }
  }

  update(dt, time) {
    if (this.anim) {
      const a = this.anim, sp = dt / 2.1;
      if (a.open) {
        if (this.doorT < 1) this.doorT = Math.min(1, this.doorT + sp);
        else if (this.rampT < 1) this.rampT = Math.min(1, this.rampT + sp * 0.9);
        else { this.anim = null; this.panelScreen.emissive.set(0x3ddc97); a.res(); }
      } else {
        if (this.rampT > 0) this.rampT = Math.max(0, this.rampT - sp * 0.9);
        else if (this.doorT > 0) this.doorT = Math.max(0, this.doorT - sp);
        else { this.anim = null; this.panelScreen.emissive.set(0x2f86ff); a.res(); }
      }
      this.applyDoor(); this.applyRamp();
    }
    if (this.holdLight) {
      const k = Math.max(this.doorT, 0) * 1;
      this.holdLight.intensity = this.holdLight2.intensity = 40 * k; this.holdLightMat.emissiveIntensity = 2.5 * k;
    }
    // feux anticollision clignotants
    const blink = (time % 1.2) < 0.08;
    this.beacon.material.emissiveIntensity = blink ? 12 : 0.3;
    if (this.engineSpin) this.fans?.forEach(f => f.rotation.z += dt * this.engineSpin);
  }
}
