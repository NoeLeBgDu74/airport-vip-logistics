// Remorque porte-voiture double essieu attelée au fourgon. Le modèle est procédural pour l'instant
// (plateau, garde-boue, rampes, treuil). La physique est réelle : corps Rapier + 4 roues suspendues,
// rotule d'attelage. La voiture est montée au treuil puis bloquée sur le plateau, et son poids
// s'ajoute à celui de la remorque.
import * as THREE from 'three';
import { R } from '../core/physics.js';
import { buildWheel } from './vanModel.js';

const UP = new THREE.Vector3(0, 1, 0);
export const TR = {
  bedL: 5.6, bedW: 2.15, deck: 0.62,   // longueur / largeur du plateau, hauteur du plancher au-dessus du sol
  bar: 1.7,                            // longueur du timon (avant du plateau → boule d'attelage)
  hitchY: 0.5,                         // hauteur de la boule d'attelage
  wr: 0.3, axles: [-0.25, 0.55],       // rayon de roue, position des essieux (z local)
  mass: 780,
};
const BODY_Y = 0.55;                   // hauteur de l'origine du corps au-dessus du sol (sur ses roues)

export class Trailer {
  constructor(game, van) {
    this.game = game; this.van = van; this.cargo = null; this.anim = null; this.rampT = 0;
    this.prevPos = new THREE.Vector3(); this.curPos = new THREE.Vector3(); this.prevQuat = new THREE.Quaternion(); this.curQuat = new THREE.Quaternion();
    this.pose = new THREE.Object3D(); // pose physique (prédite d'un pas) : support de la voiture chargée
    this.buildMesh(); this.buildPhysics(); this.placeBehind();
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
      box(0.42, 0.04, 0.18, sx * 0.62, y0 + 0.01, 0, deckM);                       // chemins de roulement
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
      const piv = new THREE.Group(); piv.position.set(sx * 0.62, y0, -L / 2); g.add(piv);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.9), galv); r.position.z = -0.95; r.castShadow = true; piv.add(r);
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
  applyRamps() { const down = -Math.asin(Math.min(0.95, TR.deck / 1.9)); for (const r of this.ramps) r.rotation.x = Math.PI / 2 * (1 - this.rampT) + down * this.rampT; } // relevées (route) ↔ posées au sol

  buildPhysics() {
    const w = this.game.phys.world;
    this.body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, BODY_Y + 0.05, 0).setAngularDamping(1.0).setLinearDamping(0.02).setCanSleep(false));
    const y0 = TR.deck - BODY_Y;
    w.createCollider(R.ColliderDesc.cuboid(TR.bedW / 2, 0.1, TR.bedL / 2).setTranslation(0, y0 - 0.1, 0).setMass(TR.mass * 0.85).setFriction(0.5), this.body);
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
    this.readPose(); this.prevPos.copy(this.curPos); this.prevQuat.copy(this.curQuat); this.updatePose(0);
  }
  readPose() { const t = this.body.translation(), r = this.body.rotation(); this.curPos.set(t.x, t.y, t.z); this.curQuat.set(r.x, r.y, r.z, r.w); }
  // pose au pas suivant (vitesse × dt) : la voiture verrouillée reste exactement sur le plateau
  updatePose(dt) {
    const lv = this.body.linvel(), av = this.body.angvel();
    this.pose.position.copy(this.curPos).add(new THREE.Vector3(lv.x, lv.y, lv.z).multiplyScalar(dt));
    const w = new THREE.Vector3(av.x, av.y, av.z), ang = w.length() * dt;
    this.pose.quaternion.copy(this.curQuat); if (ang > 1e-6) this.pose.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(w.normalize(), ang));
    this.pose.updateMatrixWorld(true);
  }

  // Position locale du point de chargement (derrière les rampes) et de la place sur le plateau
  loadPoint(car) { return new THREE.Vector3(0, 0, -TR.bedL / 2 - 1.9 - car.def.length / 2 + 0.6); }
  // La voiture est-elle en place derrière la remorque (dans l'axe, à l'arrêt) ?
  canLoad(car) {
    if (this.cargo || this.anim || !car || car.locked) return false;
    const inv = this.curQuat.clone().invert();
    const lp = car.position.clone().sub(this.curPos).applyQuaternion(inv);
    const f = car.forward().applyQuaternion(inv);
    return Math.abs(lp.x) < 1.6 && lp.z < -TR.bedL / 2 && lp.z > -TR.bedL / 2 - car.def.length - 4 && f.z > 0.8 && car.kmh < 2 && this.van.kmh < 1;
  }
  worldPoint(x, y, z) { return new THREE.Vector3(x, y, z).applyQuaternion(this.mesh.quaternion).add(this.mesh.position); }
  rearWorld() { return this.worldPoint(0, 0, -TR.bedL / 2 - 1.5); }

  // Treuil : rampes baissées → voiture tirée sur le plateau → rampes relevées
  load(car) {
    return new Promise(res => {
      car.lockTo(this.pose); car.colliders?.forEach(c => c.setEnabled(false));
      const from = new THREE.Matrix4().copy(car.locked.local);
      const to = new THREE.Matrix4().compose(new THREE.Vector3(0, TR.deck - BODY_Y + car.bodyY - 0.02, -0.15), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      this.anim = { t: 0, car, from, to, dur: 6, res, kind: 'load' };
      this.game.audio.hydraulic?.(1.2);
    });
  }
  unload() {
    return new Promise(res => {
      const car = this.cargo; if (!car) return res();
      const lp = this.loadPoint(car);
      const to = new THREE.Matrix4().compose(new THREE.Vector3(0, car.bodyY + 0.05 - BODY_Y, lp.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      this.anim = { t: 0, car, from: car.locked.local.clone(), to, dur: 6, res, kind: 'unload' };
      if (this.cargoCol) { this.game.phys.world.removeCollider(this.cargoCol, true); this.cargoCol = null; }
      this.game.audio.hydraulic?.(1.2);
    });
  }
  // fin / abandon de contrat : plateau vide, rampes relevées
  clear() {
    if (this.cargoCol) { this.game.phys.world.removeCollider(this.cargoCol, true); this.cargoCol = null; }
    if (this.cargo) this.cargo.onTrailer = null;
    this.cargo = null; this.anim = null; this.rampT = 0; this.applyRamps();
  }
  finishAnim() {
    const a = this.anim; this.anim = null; const w = this.game.phys.world;
    if (a.kind === 'load') {
      this.cargo = a.car; a.car.onTrailer = this;
      // le poids de la voiture s'ajoute à la remorque ; sa caisse devient un volume de collision du plateau
      const c = a.car, hy = Math.max(0.4, (c.height || 1.3) / 2 - 0.1);
      this.cargoCol = w.createCollider(R.ColliderDesc.cuboid(c.width / 2 - 0.1, hy, c.def.length / 2 - 0.15).setTranslation(0, TR.deck - BODY_Y + hy + 0.1, -0.15).setMass(c.def.mass).setFriction(0.4), this.body);
    } else {
      const c = a.car; this.cargo = null; c.onTrailer = null;
      const m = new THREE.Matrix4().multiplyMatrices(this.pose.matrixWorld, a.to), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3());
      c.unlock(); c.colliders?.forEach(k => k.setEnabled(true));
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q); c.teleport(p.x, Math.max(0, p.y - c.bodyY - 0.05), p.z, Math.atan2(f.x, f.z));
    }
    a.res();
  }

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
    if (this.anim) {
      const a = this.anim; a.t += dt; const k = Math.min(1, a.t / a.dur);
      // 0–15 % rampes qui descendent, 15–85 % treuil, 85–100 % rampes qui remontent
      this.rampT = k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1;
      const m = THREE.MathUtils.smoothstep(k, 0.15, 0.85);
      const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s = new THREE.Vector3();
      a.from.decompose(p0, q0, s); a.to.decompose(p1, q1, s);
      const p = p0.clone().lerp(p1, m), lift = Math.sin(m * Math.PI) * 0.12; p.y += lift; // petite bosse au passage de la rampe
      const pitch = (a.kind === 'load' ? -1 : 1) * Math.sin(m * Math.PI) * 0.12;
      const q = q0.clone().slerp(q1, m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch));
      a.car.locked.local.compose(p, q, new THREE.Vector3(1, 1, 1));
      this.applyRamps();
      if (k >= 1) this.finishAnim();
    }
    this.updatePose(dt);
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
