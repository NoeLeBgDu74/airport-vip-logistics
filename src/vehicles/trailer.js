// Remorque porte-voiture double essieu attelée au fourgon. Le modèle est procédural pour l'instant
// (plateau, garde-boue, rampes, treuil). La physique est réelle : corps Rapier + 4 roues suspendues,
// rotule d'attelage. La voiture est montée au treuil puis bloquée sur le plateau, et son poids
// s'ajoute à celui de la remorque.
import * as THREE from 'three';
import { R } from '../core/physics.js';
import { buildWheel } from './vanModel.js';
import { Carrier } from './carrier.js';

const UP = new THREE.Vector3(0, 1, 0);
export const TR = {
  bedL: 5.6, bedW: 2.15, deck: 0.62,   // longueur / largeur du plateau, hauteur du plancher au-dessus du sol
  bar: 1.7,                            // longueur du timon (avant du plateau → boule d'attelage)
  hitchY: 0.5,                         // hauteur de la boule d'attelage
  wr: 0.3, axles: [-0.25, 0.55],       // rayon de roue, position des essieux (z local)
  mass: 780,
  rampL: 2.6, rampW: 0.55, rampX: 0.78, // rampes : longueur (pente ~14°), largeur, écartement
};
const RAMP_DOWN = -Math.asin(Math.min(0.95, TR.deck / TR.rampL));
const BODY_Y = 0.55;                   // hauteur de l'origine du corps au-dessus du sol (sur ses roues)

export class Trailer {
  constructor(game, van) {
    this.game = game; this.van = van; this.rampT = 0; this.bodyY = BODY_Y;
    this.prevPos = new THREE.Vector3(); this.curPos = new THREE.Vector3(); this.prevQuat = new THREE.Quaternion(); this.curQuat = new THREE.Quaternion();
    this.buildMesh(); this.buildPhysics();
    this.carrier = new Carrier(game, this, { deckY: TR.deck - BODY_Y, spotZ: -0.15, rearZ: -TR.bedL / 2, frontZ: TR.bedL / 2 - 0.1, reach: TR.rampL, rampCols: this.rampCols,
      stopped: () => this.van.kmh < 1, onAnim: t => { this.rampT = t; this.applyRamps(); } });
    this.placeBehind();
  }

  buildMesh() {
    const g = this.mesh = new THREE.Group(); g.name = 'trailer';
    const steel = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.55, metalness: 0.7 });
    const galv = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.35, metalness: 0.9 });
    const deckM = new THREE.MeshStandardMaterial({ color: 0x5d6168, roughness: 0.75, metalness: 0.6 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.45 });
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
    const y0 = TR.deck - BODY_Y, L = TR.bedL, W = TR.bedW;
    box(W, 0.06, L, 0, y0 - 0.03, 0, deckM);                                       // plancher
    for (const sx of [-1, 1]) {
      box(0.1, 0.16, L, sx * (W / 2 - 0.05), y0 - 0.12, 0, steel);                 // longerons
      box(0.06, 0.1, L, sx * (W / 2 + 0.01), y0 + 0.03, 0, galv);                  // rebords
      const mg = box(0.36, 0.05, 1.7, sx * (W / 2 + 0.2), TR.wr * 2 + 0.06 - BODY_Y, (TR.axles[0] + TR.axles[1]) / 2, galv); // garde-boue
      mg.rotation.x = 0;
      box(0.06, 0.2, 0.12, sx * (W / 2 - 0.05), y0 - 0.02, -L / 2 + 0.06, orange);  // feux arrière (supports)
    }
    for (let k = -2; k <= 2; k++) box(W - 0.1, 0.08, 0.08, 0, y0 - 0.16, k * L / 5, steel); // traverses
    // timon en V + boule
    const zf = L / 2, zh = zf + TR.bar, hy = TR.hitchY - BODY_Y;
    for (const sx of [-1, 1]) {
      const a = new THREE.Vector3(sx * (W / 2 - 0.1), y0 - 0.12, zf), b = new THREE.Vector3(0, hy, zh);
      const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, len), steel);
      m.position.copy(a).lerp(b, 0.5); m.lookAt(b); g.add(m);
    }
    box(0.14, 0.12, 0.3, 0, hy, zh - 0.1, steel);
    // treuil + cale-roues à l'avant du plateau
    box(0.5, 0.25, 0.3, 0, y0 + 0.13, zf - 0.25, orange);
    box(W - 0.3, 0.5, 0.06, 0, y0 + 0.25, zf - 0.05, galv);
    // rampes arrière (pivotent : relevées pendant la route)
    this.ramps = [];
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * TR.rampX, y0, -L / 2); g.add(piv);
      const r = new THREE.Mesh(new THREE.BoxGeometry(TR.rampW, 0.05, TR.rampL), galv); r.position.set(0, -0.025, -TR.rampL / 2); r.castShadow = true; piv.add(r);
      for (let k = 1; k < 9; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(TR.rampW - 0.04, 0.025, 0.03), steel); s.position.set(0, 0.01, -k * TR.rampL / 9); piv.add(s); } // barrettes antidérapantes
      for (const ex of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, TR.rampL), steel); e.position.set(ex * (TR.rampW / 2 - 0.015), 0.01, -TR.rampL / 2); piv.add(e); }
      this.ramps.push(piv);
    }
    // plaque + liseré NewGen
    box(0.52, 0.11, 0.02, 0, y0 - 0.12, -L / 2 - 0.02, new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4 }));
    this.tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a10, emissiveIntensity: 0.4 });
    for (const sx of [-1, 1]) box(0.18, 0.08, 0.04, sx * (W / 2 - 0.2), y0 - 0.1, -L / 2 - 0.03, this.tailMat);
    // roues
    this.wheels = [];
    for (const z of TR.axles) for (const sx of [-1, 1]) {
      const pv = new THREE.Group(); pv.position.set(sx * (W / 2 + 0.2), TR.wr - BODY_Y, z); pv.add(buildWheel(TR.wr, 0.2)); g.add(pv);
      this.wheels.push({ pivot: pv, x: sx * (W / 2 + 0.2), z, rot: 0 });
    }
    this.applyRamps();
    this.game.scene.add(g);
  }
  applyRamps() { for (const r of this.ramps) r.rotation.x = Math.PI / 2 * (1 - this.rampT) + RAMP_DOWN * this.rampT; } // relevées (route) ↔ posées au sol
  get kmh() { return this.van.kmh; }

  buildPhysics() {
    const w = this.game.phys.world;
    this.body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, BODY_Y + 0.05, 0).setAngularDamping(1.0).setLinearDamping(0.02).setCanSleep(false));
    const y0 = TR.deck - BODY_Y;
    w.createCollider(R.ColliderDesc.cuboid(TR.bedW / 2, 0.1, TR.bedL / 2).setTranslation(0, y0 - 0.1, 0).setMass(TR.mass * 0.85).setFriction(0.5), this.body);
    // rampes posées : volumes inclinés (actifs seulement quand elles sont au sol) + butée avant du plateau
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), RAMP_DOWN), th = 0.08;
    const c = new THREE.Vector3(0, -th, -TR.rampL / 2).applyQuaternion(q);
    this.rampCols = [-1, 1].map(sx => {
      const col = w.createCollider(R.ColliderDesc.cuboid(TR.rampW / 2, th, TR.rampL / 2).setTranslation(sx * TR.rampX, y0 + c.y, -TR.bedL / 2 + c.z).setRotation(q).setMass(15).setFriction(1.2), this.body);
      col.setEnabled(false); return col;
    });
    w.createCollider(R.ColliderDesc.cuboid(TR.bedW / 2 - 0.15, 0.25, 0.05).setTranslation(0, y0 + 0.25, TR.bedL / 2 - 0.05).setMass(20), this.body);
    w.createCollider(R.ColliderDesc.cuboid(0.15, 0.08, TR.bar / 2).setTranslation(0, TR.hitchY - BODY_Y, TR.bedL / 2 + TR.bar / 2 - 0.3).setMass(TR.mass * 0.15).setSensor(true), this.body); // timon (sans collision)
    const vc = this.vc = w.createVehicleController(this.body);
    vc.indexUpAxis = 1; vc.setIndexForwardAxis = 2;
    this.wheels.forEach((wh, i) => {
      vc.addWheel({ x: wh.x, y: TR.wr + 0.2 - BODY_Y, z: wh.z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, 0.2, TR.wr);
      vc.setWheelSuspensionStiffness(i, 60); vc.setWheelSuspensionCompression(i, 3); vc.setWheelSuspensionRelaxation(i, 3.5);
      vc.setWheelMaxSuspensionTravel(i, 0.15); vc.setWheelMaxSuspensionForce(i, 60000); vc.setWheelFrictionSlip(i, 2.2); vc.setWheelSideFrictionStiffness(i, 1);
    });
    this.hitch();
  }
  // Rotule : boule à l'arrière du fourgon ↔ tête d'attelage au bout du timon (pas de contact entre les deux corps)
  hitch() {
    const w = this.game.phys.world, v = this.van;
    if (this.joint) { w.removeImpulseJoint(this.joint, true); this.joint = null; }
    const vanAnchor = { x: 0, y: TR.hitchY - v.bodyY, z: -v.def.length / 2 - 0.25 };
    const trAnchor = { x: 0, y: TR.hitchY - BODY_Y, z: TR.bedL / 2 + TR.bar };
    this.joint = w.createImpulseJoint(R.JointData.spherical(vanAnchor, trAnchor), v.body, this.body, true);
    this.joint.setContactsEnabled(false);
  }
  // Replace la remorque dans l'axe, derrière le fourgon (après une téléportation du fourgon)
  placeBehind() {
    const v = this.van, f = new THREE.Vector3(0, 0, 1).applyQuaternion(v.curQuat), q = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(f.x, f.z));
    const back = -(v.def.length / 2 + 0.25) - (TR.bedL / 2 + TR.bar);
    const p = new THREE.Vector3(0, 0, back).applyQuaternion(q).add(v.curPos);
    this.body.setTranslation({ x: p.x, y: BODY_Y + 0.05, z: p.z }, true); this.body.setRotation(q, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.readPose(); this.prevPos.copy(this.curPos); this.prevQuat.copy(this.curQuat); this.carrier?.updatePose(0);
  }
  readPose() { const t = this.body.translation(), r = this.body.rotation(); this.curPos.set(t.x, t.y, t.z); this.curQuat.set(r.x, r.y, r.z, r.w); }


  // chargement : délégué au plateau partagé (voir carrier.js)
  get cargo() { return this.carrier.cargo; }
  get anim() { return this.carrier.anim; }
  loadPoint(car) { return this.carrier.loadPoint(car); }
  canLoad(car) { return this.carrier.canLoad(car); }
  worldPoint(x, y, z) { return this.carrier.worldPoint(x, y, z); }
  rearWorld() { return this.carrier.rearWorld(); }
  load(car) { return this.carrier.load(car); }
  get rampsDown() { return this.carrier.rampsDown; }
  setRamps(d) { return this.carrier.setRamps(d); }
  onDeck(car) { return this.carrier.onDeck(car); }
  canStrap(car) { return this.carrier.canStrap(car); }
  strap(car) { this.carrier.strap(car); }
  unstrap() { this.carrier.unstrap(); }
  unload() { return this.carrier.unload(); }
  clear() { this.carrier.clear(); }

  step(dt) {
    this.prevPos.copy(this.curPos); this.prevQuat.copy(this.curQuat);
    // freins : suivent le fourgon (et serrés quand personne ne conduit)
    const v = this.van, brake = !v.driver ? 1 : (v.brakeLamp && !v.reverse ? 0.7 : 0);
    for (let i = 0; i < 4; i++) this.vc.setWheelBrake(i, brake * 2200 * dt);
    this.vc.updateVehicle(dt);
    // butée souple : au-delà de ~60° entre fourgon et remorque, on la ramène (sinon elle traverse le fourgon en marche arrière)
    const yawOf = q => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); };
    let rel = yawOf(this.curQuat) - yawOf(v.curQuat); rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const lim = 1.05;
    if (Math.abs(rel) > lim) {
      const m = this.body.mass(), av = this.body.angvel();
      this.body.applyTorqueImpulse({ x: 0, y: -Math.sign(rel) * (Math.abs(rel) - lim) * m * 60 * dt - av.y * m * 0.5 * dt, z: 0 }, true);
    }
    this.readPose();
    this.carrier.step(dt);
  }
  render(alpha, dt) {
    this.mesh.position.lerpVectors(this.prevPos, this.curPos, alpha);
    this.mesh.quaternion.slerpQuaternions(this.prevQuat, this.curQuat, alpha);
    const lv = this.body.linvel(), f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.curQuat), spd = lv.x * f.x + lv.y * f.y + lv.z * f.z;
    this.wheels.forEach((w, i) => {
      const len = this.vc.wheelSuspensionLength(i) ?? 0.15;
      w.pivot.position.y = TR.wr + 0.2 - BODY_Y - len;
      w.rot += spd / TR.wr * dt; w.pivot.rotation.x = w.rot;
    });
    this.tailMat.emissiveIntensity = this.van.brakeLamp ? 4 : (this.van.lights ? 1.2 : 0.25);
  }
}
