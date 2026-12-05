// Vie de l'aéroport : tracteurs à bagages en circulation, personnel au sol, trafic aérien en arrière-plan, annonces
import * as THREE from 'three';
import { R } from '../core/physics.js';
import { CargoPlane } from './cargoPlane.js';
import { makeCharacter } from '../player/player.js';
import { L } from './layout.js';

const ANNOUNCES = [
  'Mesdames et messieurs, le vol cargo NewGen sept cent quarante et un est en cours de préparation au poste un.',
  'Information sécurité : la vitesse est limitée à quarante kilomètres heure sur l’aire de trafic cargo.',
  'Le personnel de piste est prié de rejoindre le poste deux pour le chargement du vol Aérofret deux cent douze.',
  'Rappel : tout véhicule stationné sur l’aire de trafic doit avoir son frein à main serré.',
  'Bienvenue à l’aéroport NewGen International, zone cargo. Merci de respecter les consignes de sécurité.',
];

function buildTug() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xf2c21b, roughness: 0.5, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.7 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.6, 0.7, 2.8), body, 0, 0.65, 0);
  add(new THREE.BoxGeometry(1.5, 0.9, 1.0), body, 0, 1.45, -0.6);
  add(new THREE.BoxGeometry(1.3, 0.05, 1.4), dark, 0, 2.15, -0.2);
  for (const [x, z] of [[0.75, 0.9], [-0.75, 0.9], [0.75, -0.9], [-0.75, -0.9]]) add(new THREE.CylinderGeometry(0.33, 0.33, 0.3, 12).rotateZ(Math.PI / 2), dark, x, 0.33, z);
  const beacon = add(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0x331a00, emissive: 0xff8a00, emissiveIntensity: 3 }), 0, 2.25, -0.2);
  g.userData.beacon = beacon;
  return g;
}
function buildCart() {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x8c939b, metalness: 0.7, roughness: 0.4 });
  const cover = new THREE.MeshStandardMaterial({ color: 0x2f86ff, roughness: 0.6 });
  const a = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 2.6), frame); a.position.y = 0.55; g.add(a);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 2.4), cover); b.position.y = 1.2; b.castShadow = true; g.add(b);
  return g;
}

export class Ambient {
  constructor(game) { this.game = game; this.tugs = []; this.workers = []; this.annT = 40; this.trafficT = 25; this.traffic = null; }
  async init() {
    const g = this.game, world = g.phys.world;
    const loops = [
      [[-222, -128], [-120, -128], [-108, -190], [-120, -250], [-222, -300], [-236, -210]],
      [[140, -255], [250, -255], [252, -325], [140, -328], [125, -290]],
    ];
    loops.forEach((pts, li) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.3);
      for (let k = 0; k < (li === 0 ? 2 : 1); k++) {
        const tug = buildTug(); g.scene.add(tug);
        const carts = [buildCart(), buildCart()]; carts.forEach(c => g.scene.add(c));
        const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
        world.createCollider(R.ColliderDesc.cuboid(0.8, 0.9, 1.4).setTranslation(0, 0.9, 0), body);
        this.tugs.push({ tug, carts, body, curve, u: k * 0.5, len: curve.getLength(), speed: 5.5 + li });
      }
    });
    // personnel au sol (gilets orange / jaunes)
    const routes = [[[L.stand.x - 9, L.stand.z + 2], [L.stand.x - 9, L.stand.z - 40]], [[-196, -106], [-110, -106]], [[L.stand2.x + 8, L.stand2.z + 3], [L.stand2.x + 8, L.stand2.z - 30]]];
    for (const [i, r] of routes.entries()) {
      const c = await makeCharacter({ body: i === 1 ? 0x2b3138 : 0xff7a1a, joints: 0xf2f25a });
      g.scene.add(c.root); c.actions.walk.play(); c.actions.idle.play(); c.actions.idle.setEffectiveWeight(0);
      this.workers.push({ ...c, a: new THREE.Vector3(r[0][0], 0, r[0][1]), b: new THREE.Vector3(r[1][0], 0, r[1][1]), t: Math.random(), dir: 1, pause: 0 });
    }
    // trafic aérien d'arrière-plan
    this.traffic = new CargoPlane(g, { x: 0, z: 0, livery: 'other', lite: true, name: 'Aérofret 777F' });
    this.traffic.group.visible = false;
    this.jet = g.audio.createJet();
  }
  update(dt, time) {
    const g = this.game;
    for (const t of this.tugs) {
      t.u = (t.u + t.speed * dt / t.len) % 1;
      const p = t.curve.getPointAt(t.u), q = t.curve.getTangentAt(t.u), yaw = Math.atan2(q.x, q.z);
      t.tug.position.copy(p); t.tug.rotation.y = yaw;
      t.body.setNextKinematicTranslation({ x: p.x, y: 0, z: p.z }); t.body.setNextKinematicRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
      t.carts.forEach((c, i) => { const u = (t.u - (3.6 * (i + 1)) / t.len + 1) % 1; const cp = t.curve.getPointAt(u), ct = t.curve.getTangentAt(u); c.position.copy(cp); c.rotation.y = Math.atan2(ct.x, ct.z); });
      t.tug.userData.beacon.material.emissiveIntensity = (time * 2 + t.u * 7) % 1 < 0.5 ? 4 : 0.3;
    }
    for (const w of this.workers) {
      if (w.pause > 0) { w.pause -= dt; w.actions.walk.setEffectiveWeight(0); w.actions.idle.setEffectiveWeight(1); w.mixer.update(dt); continue; }
      w.actions.walk.setEffectiveWeight(1); w.actions.idle.setEffectiveWeight(0);
      const len = w.a.distanceTo(w.b); w.t += w.dir * 1.3 * dt / len;
      if (w.t > 1 || w.t < 0) { w.t = Math.max(0, Math.min(1, w.t)); w.dir *= -1; w.pause = 2 + Math.random() * 4; }
      w.root.position.lerpVectors(w.a, w.b, w.t);
      const d = w.dir > 0 ? w.b.clone().sub(w.a) : w.a.clone().sub(w.b); w.root.rotation.y = Math.atan2(d.x, d.z);
      w.mixer.update(dt);
    }
    // trafic : décollages / atterrissages alternés sur la piste
    const tr = this.traffic; if (!tr) return;
    if (!this.flight) { this.trafficT -= dt; if (this.trafficT <= 0) this.startFlight(); }
    else this.updateFlight(dt);
    tr.update(dt, time);
    // annonces
    this.annT -= dt;
    if (this.annT <= 0 && g.state === 'play') { this.annT = 110 + Math.random() * 80; const p = g.focusPos(); if (p.z < -10) g.audio.announce(ANNOUNCES[(Math.random() * ANNOUNCES.length) | 0]); }
  }
  startFlight() {
    const takeoff = !this.lastTakeoff; this.lastTakeoff = takeoff;
    this.flight = takeoff ? { type: 'to', x: -920, y: 0, v: 0, pitch: 0 } : { type: 'land', x: 2600, y: 150, v: 78, pitch: 0.05 };
    this.traffic.group.visible = true; this.traffic.gear.visible = true;
  }
  updateFlight(dt) {
    const f = this.flight, rz = L.runway.z;
    if (f.type === 'to') {
      f.v += 3.2 * dt; f.x += f.v * dt;
      if (f.v > 70) { f.pitch = Math.min(0.17, f.pitch + dt * 0.06); f.y += f.v * Math.sin(f.pitch) * dt; }
      if (f.y > 30) this.traffic.gear.visible = false;
      this.traffic.setPose(f.x, f.y, rz, Math.PI / 2, -f.pitch);
      if (f.y > 600 || f.x > 4000) this.endFlight();
    } else {
      if (f.y > 0) { f.x -= f.v * dt; f.y = Math.max(0, f.y - f.v * Math.tan(0.052) * dt); if (f.y === 0) f.pitch = 0; }
      else { f.v = Math.max(0, f.v - 2.6 * dt); f.x -= f.v * dt; if (f.v < 12) this.endFlight(); }
      this.traffic.setPose(f.x, f.y, rz, -Math.PI / 2, -f.pitch);
    }
    this.traffic.engineSpin = 30;
    const d = this.game.focusPos().distanceTo(this.traffic.group.position);
    const thr = f.type === 'to' ? (f.v > 0 ? 1 : 0.4) : 0.55;
    this.jet?.set(Math.max(0, 1 - d / 1800) * thr * 0.9, thr);
  }
  endFlight() { this.flight = null; this.traffic.group.visible = false; this.trafficT = 70 + Math.random() * 60; this.jet?.set(0, 0); }
}
