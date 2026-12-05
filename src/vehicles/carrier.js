// Plateau porte-voiture partagé par la remorque et la dépanneuse : un treuil tire la voiture sur le plateau,
// où elle est ensuite bloquée. La voiture suit alors exactement le plateau : son corps devient cinématique
// et sa pose est prédite d'un pas. Son poids s'ajoute au porteur via un volume de collision fixé au plateau.
// host doit fournir : body (Rapier), curPos, curQuat et mesh (rendu).
import * as THREE from 'three';
import { R } from '../core/physics.js';

export class Carrier {
  // o : deckY = hauteur du plancher dans le repère du corps, spotZ = centre de la place, rearZ = bord arrière,
  //     reach = longueur des rampes, onAnim(rampT) = animation des rampes / du plateau, stopped() = porteur à l'arrêt
  constructor(game, host, o) {
    this.game = game; this.host = host; this.o = o; this.cargo = null; this.anim = null; this.cargoCol = null; this.rampT = 0;
    this.rampTarget = 0; this.rampCols = o.rampCols || []; // rampes physiques (remorque) : on peut monter la voiture en roulant
    this.pose = new THREE.Object3D();
  }
  get rampsDown() { return this.rampTarget === 1; }
  get rampsReady() { return this.rampT > 0.98; }
  // bouton : baisser / relever les rampes (refusé en roulant ou pendant un chargement au treuil)
  setRamps(down) {
    if (this.anim || (!this.o.stopped() && down)) return false;
    if (this.rampTarget !== (down ? 1 : 0)) { this.rampTarget = down ? 1 : 0; this.game.audio.hydraulic?.(0.8); }
    return true;
  }
  // position d'une voiture dans le repère du plateau
  localOf(car) { return car.position.clone().sub(this.host.curPos).applyQuaternion(this.host.curQuat.clone().invert()); }
  // voiture entièrement posée sur le plateau (roues sur le plancher), arrêtée
  onDeck(car) {
    if (!car || car.locked) return false;
    const lp = this.localOf(car), half = car.def.length / 2, o = this.o;
    return Math.abs(lp.x) < 0.75 && lp.z - half > o.rearZ - 0.25 && lp.z + half < (o.frontZ ?? 3) + 0.3 && lp.y > o.deckY - 0.1 && lp.y < o.deckY + car.bodyY + 0.6;
  }
  // voiture sur le plateau ou sur les rampes (pour refuser de relever les rampes sous ses roues)
  onRamps(car) {
    if (!car || car.locked) return false;
    const lp = this.localOf(car), half = car.def.length / 2;
    return Math.abs(lp.x) < 1.4 && lp.z - half < this.o.rearZ + 0.2 && lp.z + half > this.o.rearZ - (this.o.reach + 0.2) && lp.y > this.groundY() + car.bodyY * 0.6 && !this.onDeck(car);
  }
  canStrap(car) { return !this.cargo && !this.anim && this.onDeck(car) && car.kmh < 1.5 && !car.driver; }
  // sangler : la voiture reste exactement où elle est, mais devient solidaire du plateau
  strap(car) {
    this.updatePose(0); car.lockTo(this.pose); car.colliders?.forEach(c => c.setEnabled(false));
    this.cargo = car; car.onCarrier = this; this.addCargoCol(car, this.localOf(car));
    this.game.audio.strap?.();
  }
  unstrap() {
    const c = this.cargo; if (!c) return;
    if (this.cargoCol) { this.game.phys.world.removeCollider(this.cargoCol, true); this.cargoCol = null; }
    this.cargo = null; c.onCarrier = null;
    const lv = this.host.body.linvel();
    c.unlock(); c.colliders?.forEach(k => k.setEnabled(true)); c.body.setLinvel(lv, true); c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.game.audio.strap?.();
  }
  addCargoCol(c, lp) {
    const hy = Math.max(0.4, (c.height || 1.3) / 2 - 0.1);
    this.cargoCol = this.game.phys.world.createCollider(R.ColliderDesc.cuboid(c.width / 2 - 0.1, hy, c.def.length / 2 - 0.15).setTranslation(lp.x, this.o.deckY + hy + 0.1, lp.z).setMass(c.def.mass).setFriction(0.4), this.host.body);
  }
  // pose au pas suivant (vitesse × dt) : la voiture bloquée reste exactement sur le plateau
  updatePose(dt) {
    const h = this.host, lv = h.body.linvel(), av = h.body.angvel();
    this.pose.position.copy(h.curPos).add(new THREE.Vector3(lv.x, lv.y, lv.z).multiplyScalar(dt));
    const w = new THREE.Vector3(av.x, av.y, av.z), ang = w.length() * dt;
    this.pose.quaternion.copy(h.curQuat); if (ang > 1e-6) this.pose.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(w.normalize(), ang));
    this.pose.updateMatrixWorld(true);
  }
  groundY() { return -this.host.bodyY; } // sol, dans le repère du corps
  loadPoint(car) { return new THREE.Vector3(0, 0, this.o.rearZ - this.o.reach - car.def.length / 2 + 0.6); }
  canLoad(car) {
    if (this.cargo || this.anim || !car || car.locked) return false;
    const h = this.host, inv = h.curQuat.clone().invert();
    const lp = car.position.clone().sub(h.curPos).applyQuaternion(inv), f = car.forward().applyQuaternion(inv);
    return Math.abs(lp.x) < 1.6 && lp.z < this.o.rearZ && lp.z > this.o.rearZ - car.def.length - 4.5 && f.z > 0.8 && car.kmh < 2 && this.o.stopped();
  }
  worldPoint(x, y, z) { return new THREE.Vector3(x, y, z).applyQuaternion(this.host.mesh.quaternion).add(this.host.mesh.position); }
  rearWorld() { return this.worldPoint(0, 0, this.o.rearZ - 1.4); }

  load(car) {
    return new Promise(res => {
      car.lockTo(this.pose); car.colliders?.forEach(c => c.setEnabled(false));
      const from = car.locked.local.clone();
      const to = new THREE.Matrix4().compose(new THREE.Vector3(0, this.o.deckY + car.bodyY - 0.02, this.o.spotZ), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      this.anim = { t: 0, car, from, to, dur: this.o.dur || 6, res, kind: 'load' };
      this.game.audio.hydraulic?.(1.2);
    });
  }
  unload() {
    return new Promise(res => {
      const car = this.cargo; if (!car) return res();
      const lp = this.loadPoint(car);
      const to = new THREE.Matrix4().compose(new THREE.Vector3(0, this.groundY() + car.bodyY + 0.05, lp.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      this.anim = { t: 0, car, from: car.locked.local.clone(), to, dur: this.o.dur || 6, res, kind: 'unload' };
      if (this.cargoCol) { this.game.phys.world.removeCollider(this.cargoCol, true); this.cargoCol = null; }
      this.game.audio.hydraulic?.(1.2);
    });
  }
  clear() {
    if (this.cargoCol) { this.game.phys.world.removeCollider(this.cargoCol, true); this.cargoCol = null; }
    if (this.cargo) this.cargo.onCarrier = null;
    this.cargo = null; this.anim = null; this.rampT = 0; this.rampTarget = 0; this.o.onAnim?.(0); this.syncRampCols();
  }
  finishAnim() {
    const a = this.anim; this.anim = null; const w = this.game.phys.world, c = a.car;
    if (a.kind === 'load') {
      this.cargo = c; c.onCarrier = this; this.addCargoCol(c, new THREE.Vector3(0, 0, this.o.spotZ));
    } else {
      this.cargo = null; c.onCarrier = null;
      const m = new THREE.Matrix4().multiplyMatrices(this.pose.matrixWorld, a.to), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3());
      c.unlock(); c.colliders?.forEach(k => k.setEnabled(true));
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q); c.teleport(p.x, Math.max(0, p.y - c.bodyY - 0.05), p.z, Math.atan2(f.x, f.z));
    }
    a.res();
  }
  syncRampCols() { const on = this.rampT > 0.98 && !this.anim; for (const c of this.rampCols) if (c.isEnabled() !== on) c.setEnabled(on); }
  // à appeler après la mise à jour de la pose du porteur (readPose) à chaque pas physique
  step(dt) {
    if (this.anim) {
      const a = this.anim; a.t += dt; const k = Math.min(1, a.t / a.dur);
      // 0–15 % rampes / plateau qui descendent, 15–85 % treuil, 85–100 % retour en position route
      this.rampT = k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1;
      const m = THREE.MathUtils.smoothstep(k, 0.15, 0.85);
      const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s = new THREE.Vector3();
      a.from.decompose(p0, q0, s); a.to.decompose(p1, q1, s);
      const p = p0.clone().lerp(p1, m); p.y += Math.sin(m * Math.PI) * 0.12;
      const pitch = (a.kind === 'load' ? -1 : 1) * Math.sin(m * Math.PI) * (this.o.pitch ?? 0.12);
      const q = q0.clone().slerp(q1, m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch));
      a.car.locked.local.compose(p, q, new THREE.Vector3(1, 1, 1));
      this.o.onAnim?.(this.rampT);
      if (k >= 1) { this.finishAnim(); this.rampTarget = 0; }
    } else if (this.rampT !== this.rampTarget) {
      // rampes au bouton (~2 s) ; relevées d'office si le porteur roule
      if (this.rampTarget === 1 && this.host.kmh > 4 && !this.cargo?.driver) { this.rampTarget = 0; this.game.hud?.notify('Rampes relevées', 'Relevage automatique au démarrage.'); }
      this.rampT = this.rampTarget > this.rampT ? Math.min(1, this.rampT + dt / 2) : Math.max(0, this.rampT - dt / 2);
      this.o.onAnim?.(this.rampT);
    } else if (this.rampTarget === 1 && this.host.kmh > 4) { this.rampTarget = 0; this.game.hud?.notify('Rampes relevées', 'Relevage automatique au démarrage.'); }
    this.syncRampCols();
    this.updatePose(dt);
  }
}
