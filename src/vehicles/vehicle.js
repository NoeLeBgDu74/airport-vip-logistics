// Véhicule conduisible : Rapier DynamicRayCastVehicleController, boîte automatique, freins, frein à main,
// carburant, dégâts (déformation de carrosserie), feux, son moteur, arrimage (verrouillage sur un support mobile).
import * as THREE from 'three';
import { R } from '../core/physics.js';
import { loadFirst } from '../core/assets.js';
import { CATALOG } from './catalog.js';
import { buildVan, buildWheel, buildCab } from './vanModel.js';
import { prepareModel } from './modelPrep.js';
import { loadGLB } from '../core/assets.js';
import { cutBox, buildFlatbed } from './flatbed.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const _q = new THREE.Quaternion(), _f = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _r = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
// Les GLB compressés stockent positions/normales en entiers (Int16/Int8 normalisés) : recalculer les normales
// dans ces formats les met à zéro → pixels NaN que le bloom étale sur tout l'écran (écran noir au crash).
// Avant toute déformation, on convertit donc la géométrie en Float32 (une seule fois).
function dequantize(geo) {
  if (geo.userData.dq) return; geo.userData.dq = true;
  for (const k of ['position', 'normal']) {
    const a = geo.attributes[k]; if (!a || a.array instanceof Float32Array) continue;
    const f = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
    geo.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
}

export class Vehicle {
  static async create(game, id, opts = {}) {
    const v = new Vehicle(game, id, opts);
    await v.buildVisual();
    if (opts.static) v.buildStatic(opts); else v.buildPhysics(opts);
    if (v.def.bed && !opts.static) { // dépanneuse : plateau basculant + collision du plateau
      const cb = v.def.cutBox; // découpe dans le repère du visuel (le même que celui du plateau : sol = 0, avant = +z)
      if (cb) cutBox(v.visual, cb.re, cb.zMax, cb.yMin, new Set((v.wheels || []).map(w => w.pivot).filter(Boolean)));
      if (v.def.paintMetal != null) v.mesh.traverse(o => { if (o.isMesh && o.material?.userData?.isPaint) { o.material.metalness = v.def.paintMetal; o.material.roughness = 0.45; o.material.clearcoat = 0.4; } });
      const b = v.def.bed, fb = buildFlatbed(v, b); v.carrier = fb.carrier; v.bedApply = fb.apply;
      fb.carrier.o.deckY = b.top + v.visual.position.y;
      v.colliders.push(game.phys.world.createCollider(R.ColliderDesc.cuboid(b.w / 2, 0.1, (b.z0 - b.z1) / 2).setTranslation(0, fb.carrier.o.deckY - 0.1, (b.z0 + b.z1) / 2).setMass(400).setFriction(0.5), v.body));
    }
    return v;
  }
  constructor(game, id, opts) {
    this.game = game; this.id = id; this.def = { ...CATALOG[id] }; this.name = this.def.name;
    this.paint = opts.paint ?? this.def.paint;
    this.steer = 0; this.thr = 0; this.speed = 0; this.kmh = 0; this.rpm = this.def.idle; this.gear = 1; this.reverse = false; this.revT = 0; this.shiftT = 0;
    this.damage = 0; this.fuel = this.def.fuel; this.lights = false; this.handbrake = true; this.brakeLamp = 0;
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.driver = null; this.locked = null; this.noImpactT = 1; this.slip = 0;
    this.stats = { harsh: 0, impacts: 0, maxKmh: 0, dist: 0 };
    this.lastV = new THREE.Vector3(); this.accel = new THREE.Vector3();
    this.prevPos = new THREE.Vector3(); this.curPos = new THREE.Vector3(); this.prevQuat = new THREE.Quaternion(); this.curQuat = new THREE.Quaternion();
    this.onImpact = null;
  }

  // ---------- Modèle 3D ----------
  async buildVisual() {
    const def = this.def;
    this.mesh = new THREE.Group(); this.mesh.name = 'vehicle:' + this.id;
    const visual = this.visual = new THREE.Group();
    let wheels = [];
    if (def.procedural === 'van') {
      const m = buildVan({ ...def, paint: this.paint }); visual.add(m);
      this.headMat = m.userData.headMat; this.tailMat = m.userData.tailMat;
      this.paintMeshes = [m.getObjectByName('paint')];
      wheels = def.wheels.map(([x, z]) => { const p = new THREE.Group(); p.add(buildWheel(def.wheelR, 0.26)); p.position.set(x, def.wheelR, z); visual.add(p); return { x, z, r: def.wheelR, pivot: p }; });
      this.width = def.width; this.seat = new THREE.Vector3(...def.seat);
    } else if (def.file) {
      // modèle réel préparé automatiquement (échelle, orientation, roues découpées, volant)
      const g = await loadGLB(def.file);
      const p = prepareModel(g.scene.clone(true), def);
      // (découpe de caisse : faite dans create(), une fois le modèle préparé); // camion caisse → châssis nu (dépanneuse)
      visual.add(p.root);
      if (def.cab === 'van') { // modèle sans habitacle : poste de conduite détaillé (volant animé)
        const cab = buildCab(def, def.cabHalf || 1.0, new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.6 }), true); p.root.add(cab);
        const sw = cab.getObjectByName('steering'); if (sw) this.steerWheel = sw;
      }
      this.modelUrl = def.file; this.placeholder = false;
      this.paintMeshes = p.paintMeshes; this.headMat = p.headMat; this.tailMat = p.tailMat;
      this.width = p.width; this.height = p.height; this.seat = p.seat; this.steerPivot = p.steer;
      for (const m of p.paintMeshes) { const mats = Array.isArray(m.material) ? m.material : [m.material]; mats.forEach(mt => mt.userData.isPaint && mt.color.set(this.paint)); }
      wheels = p.wheels.length === 4 ? p.wheels : (() => {
        const wr = def.wheelR || 0.34, hx = this.width / 2 - 0.2, hz = def.length * 0.31, out = [];
        for (const [x, z] of [[hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) { const pv = new THREE.Group(); pv.add(buildWheel(wr, 0.26)); pv.position.set(x, wr, z); visual.add(pv); out.push({ x, z, r: wr, pivot: pv }); }
        return out;
      })();
    } else {
      const res = await loadFirst(def.models);
      if (!res) throw new Error('Modèle introuvable pour ' + def.name);
      this.placeholder = res.fallback; this.modelUrl = res.url;
      const scene = res.gltf.scene.clone(true);
      const wrap = new THREE.Group(); wrap.add(scene); visual.add(wrap);
      this.paintMeshes = [];
      scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        const n = (o.material.name || '').toLowerCase();
        if (n.includes('body_color') || n === 'paint' || n.includes('carpaint')) {
          o.material = new THREE.MeshPhysicalMaterial({ color: this.paint, metalness: 0.75, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03 });
          o.geometry = o.geometry.clone(); this.paintMeshes.push(o);
        } else if (n.includes('glass_gray') || n === 'glass') {
          o.material = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, metalness: 0.2, roughness: 0.02, transparent: true, opacity: 0.42 });
        } else if (n.includes('taillight')) {
          o.material = new THREE.MeshStandardMaterial({ color: 0x3a0000, emissive: 0xff1508, emissiveIntensity: 0.3, roughness: 0.2, transparent: true, opacity: 0.95 }); this.tailMat = o.material;
        } else if (n.includes('projector')) {
          o.material = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xfff4e6, emissiveIntensity: 0.15, roughness: 0.05, metalness: 0.5 }); this.headMat = o.material;
        } else if (n.includes('chrome')) { o.material = o.material.clone(); o.material.metalness = 1; o.material.roughness = 0.08; }
      });
      const find = re => { let r = null; scene.traverse(o => { if (!r && re.test(o.name)) r = o; }); return r; };
      const nodes = { fl: find(/wheel_?fl\b|front_?left/i), fr: find(/wheel_?fr\b|front_?right/i), rl: find(/wheel_?rl\b|rear_?left/i), rr: find(/wheel_?rr\b|rear_?right/i) };
      const center = o => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      visual.updateMatrixWorld(true);
      if (nodes.fl && nodes.rl && center(nodes.fl).z < center(nodes.rl).z) { wrap.rotation.y = Math.PI; visual.updateMatrixWorld(true); }
      let box = new THREE.Box3().setFromObject(wrap); const size = box.getSize(new THREE.Vector3());
      wrap.scale.setScalar(def.length / size.z); visual.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(wrap); const c = box.getCenter(new THREE.Vector3());
      wrap.position.set(-c.x, -box.min.y, -c.z); visual.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(wrap); this.width = box.max.x - box.min.x; this.height = box.max.y;
      if (nodes.fl && nodes.fr && nodes.rl && nodes.rr) {
        for (const k of ['fl', 'fr', 'rl', 'rr']) {
          const n = nodes[k], b = new THREE.Box3().setFromObject(n), cc = b.getCenter(new THREE.Vector3());
          const p = new THREE.Group(); p.position.copy(cc); visual.add(p); p.updateMatrixWorld(true); p.attach(n);
          wheels.push({ x: cc.x, z: cc.z, r: (b.max.y - b.min.y) / 2, pivot: p });
        }
      } else { // pas de roues séparées : roues procédurales
        const wr = 0.34, hx = this.width / 2 - 0.2, hz = def.length * 0.31;
        for (const [x, z] of [[hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) { const p = new THREE.Group(); p.add(buildWheel(wr, 0.26)); p.position.set(x, wr, z); visual.add(p); wheels.push({ x, z, r: wr, pivot: p }); }
      }
      const sw = find(/^steering_wheel$/i);
      if (sw) {
        const sc = center(sw); this.seat = new THREE.Vector3(sc.x, sc.y + 0.27, sc.z - 0.5); // tête du conducteur, derrière le volant
      } else this.seat = new THREE.Vector3(0.38, 1.05, 0.0);
      // ombre de contact (texture d'occlusion fournie avec le modèle Ferrari)
      if (/ferrari/.test(res.url)) {
        const ao = new THREE.TextureLoader().load('assets/models/ferrari_ao.png'); ao.colorSpace = THREE.SRGBColorSpace;
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(this.width * 1.35, def.length * 1.18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ao, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }));
        sh.position.y = 0.012; sh.renderOrder = 2; visual.add(sh);
      }
    }
    this.wheelR = wheels.reduce((s, w) => s + w.r, 0) / wheels.length;
    this.wheelInfo = wheels;
    // phares (une seule SpotLight par véhicule, allumée à la demande)
    this.headLight = new THREE.SpotLight(0xfff2de, 0, 70, 0.55, 0.45, 1.3);
    this.headLight.position.set(0, 0.8, def.length / 2 - 0.2); this.headLight.target.position.set(0, 0, def.length / 2 + 20);
    visual.add(this.headLight, this.headLight.target);
    this.mesh.add(visual);
    this.game.scene.add(this.mesh);
  }

  // ---------- Physique ----------
  buildPhysics({ x = 0, z = 0, y = 0, yaw = 0 }) {
    const def = this.def, world = this.game.phys.world, wr = this.wheelR, sp = def.susp;
    const bodyY = this.bodyY = wr + 0.25;
    const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    this.body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + bodyY + 0.05, z).setRotation(q)
      .setAngularDamping(0.8).setLinearDamping(0.02).setCcdEnabled(true).setCanSleep(false));
    const zs = this.wheelInfo.map(w => w.z), zf = Math.max(...zs), zr = Math.min(...zs);
    const hw = this.width / 2 - 0.08, top = def.procedural === 'van' ? 2.6 : Math.max(1.0, (this.height || 1.2) - 0.1);
    const lowY = 0.26, midY = Math.min(0.95, top * 0.55);
    const c1 = R.ColliderDesc.cuboid(hw, (midY - lowY) / 2, (zf - zr) / 2 + 0.75).setTranslation(0, (midY + lowY) / 2 - bodyY, (zf + zr) / 2).setMass(def.mass * 0.8).setFriction(0.4).setRestitution(0.05);
    const c2 = R.ColliderDesc.cuboid(hw * 0.88, (top - midY) / 2, (zf - zr) / 2 * (def.procedural === 'van' ? 1.25 : 0.6)).setTranslation(0, (top + midY) / 2 - bodyY, (zf + zr) / 2 - (def.procedural === 'van' ? 0.35 : 0.2)).setMass(def.mass * 0.2).setFriction(0.4);
    this.colliders = [world.createCollider(c1, this.body), world.createCollider(c2, this.body)];
    const vc = this.vc = world.createVehicleController(this.body);
    vc.indexUpAxis = 1; vc.setIndexForwardAxis = 2;
    this.visual.position.y = -bodyY + 9.81 / (4 * sp.k);
    this.wheels = this.wheelInfo.map((w, i) => {
      const conY = wr + sp.rest - bodyY;
      vc.addWheel({ x: w.x, y: conY, z: w.z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, sp.rest, wr);
      vc.setWheelSuspensionStiffness(i, sp.k); vc.setWheelSuspensionCompression(i, 2.6); vc.setWheelSuspensionRelaxation(i, 3.2);
      vc.setWheelMaxSuspensionTravel(i, sp.travel); vc.setWheelMaxSuspensionForce(i, def.mass * 50);
      vc.setWheelFrictionSlip(i, def.grip); vc.setWheelSideFrictionStiffness(i, 1);
      const front = w.z > (zf + zr) / 2;
      return { ...w, conY, front, drive: def.awd || (def.driveRear ? !front : front), rot: 0 };
    });
    this.nDrive = this.wheels.filter(w => w.drive).length;
    this.mass = this.body.mass();
    this.dragC = def.power / Math.pow(def.vmax / 3.6, 3);
    this.readPose(); this.prevPos.copy(this.curPos); this.prevQuat.copy(this.curQuat);
  }
  // Voiture d'exposition / stockage : simple collision fixe, aucune simulation
  buildStatic({ x = 0, z = 0, yaw = 0 }) {
    this.static = true;
    this.mesh.position.set(x, 0, z); this.mesh.rotation.y = yaw;
    const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    this.game.phys.world.createCollider(R.ColliderDesc.cuboid(this.width / 2 - 0.05, 0.55, this.def.length / 2 - 0.1).setTranslation(x, 0.6, z).setRotation(q), this.game.phys.fixed);
    this.mesh.updateMatrixWorld(true);
  }
  dispose() {
    const w = this.game.phys.world;
    if (this.vc) w.removeVehicleController(this.vc);
    if (this.body) w.removeRigidBody(this.body);
    this.sound?.stop();
    this.game.scene.remove(this.mesh);
  }
  readPose() { const t = this.body.translation(), r = this.body.rotation(); this.curPos.set(t.x, t.y, t.z); this.curQuat.set(r.x, r.y, r.z, r.w); }

  teleport(x, y, z, yaw) {
    const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    this.body.setTranslation({ x, y: y + this.bodyY + 0.05, z }, true); this.body.setRotation(q, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.readPose(); this.prevPos.copy(this.curPos); this.prevQuat.copy(this.curQuat); this.lastV.set(0, 0, 0); this.noImpactT = 1;
    this.trailer?.placeBehind(); // la remorque attelée suit
  }

  // Verrouille le véhicule sur un support (soute d'avion) : il suit exactement ses mouvements
  lockTo(group) {
    group.updateMatrixWorld(true);
    const m = new THREE.Matrix4().compose(this.curPos, this.curQuat, new THREE.Vector3(1, 1, 1));
    this.locked = { group, local: group.matrixWorld.clone().invert().multiply(m) };
    this.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
  }
  unlock() { this.locked = null; this.body.setBodyType(R.RigidBodyType.Dynamic, true); this.noImpactT = 1; }

  setLights(on) { this.lights = on; }

  // ---------- Pas physique ----------
  step(dt) {
    this.prevPos.copy(this.curPos); this.prevQuat.copy(this.curQuat);
    const b = this.body, def = this.def, vc = this.vc;
    if (this.locked) {
      const m = new THREE.Matrix4().multiplyMatrices(this.locked.group.matrixWorld, this.locked.local);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s);
      b.setNextKinematicTranslation(p); b.setNextKinematicRotation(q);
      this.curPos.copy(p); this.curQuat.copy(q); this.speed = 0; this.kmh = 0; this.thr = 0; this.rpm = def.idle;
      return;
    }
    const r = b.rotation(); _q.set(r.x, r.y, r.z, r.w);
    const fwd = _f.set(0, 0, 1).applyQuaternion(_q), up = _u.set(0, 1, 0).applyQuaternion(_q);
    const lv = b.linvel(); _v.set(lv.x, lv.y, lv.z);
    this.speed = _v.dot(fwd); const aspd = Math.abs(this.speed); this.kmh = aspd * 3.6;

    const inp = this.driver ? this.input : { throttle: 0, brake: 0, steer: 0, handbrake: true };
    // marche arrière : frein maintenu à l'arrêt
    if (!this.reverse && aspd < 0.7 && inp.brake > 0.5 && inp.throttle < 0.1) { this.revT += dt; if (this.revT > 0.3) this.reverse = true; } else this.revT = 0;
    if (this.reverse && inp.throttle > 0.5 && aspd < 0.7) this.reverse = false;
    let thrIn = inp.throttle, brkIn = inp.brake;
    if (this.reverse) { thrIn = inp.brake; brkIn = inp.throttle; }
    if (this.fuel <= 0) thrIn = 0;
    if (!this.driver) { thrIn = 0; brkIn = 1; this.reverse = false; } // véhicule abandonné : freins serrés, il s'arrête
    this.thr += (thrIn - this.thr) * Math.min(1, dt * 7);
    this.handbrake = inp.handbrake;

    // boîte automatique
    const vtop = g => (def.vmax / 3.6) * Math.pow(g / def.gears, 0.78);
    if (!this.reverse) {
      if (this.gear < def.gears && aspd > vtop(this.gear) * 0.94) { this.gear++; this.shiftT = 0.22; }
      else if (this.gear > 1 && aspd < vtop(this.gear - 1) * 0.62) { this.gear--; this.shiftT = 0.15; }
    } else this.gear = 1;
    const lo = this.gear > 1 ? vtop(this.gear - 1) * 0.55 : 0, hi = vtop(this.gear);
    const targetRpm = def.idle + clamp((aspd - lo) / Math.max(1, hi - lo)) * (def.redline - def.idle) * (this.reverse ? 0.6 : 1);
    const free = aspd < 1.5 ? this.thr * (def.redline - def.idle) * 0.45 : 0;
    this.rpm += (Math.max(targetRpm, def.idle + free) - this.rpm) * Math.min(1, dt * 10);
    this.shiftT -= dt;

    // force moteur (limitée par l'adhérence puis la puissance)
    const dmgF = 1 - this.damage / 100 * 0.35;
    let F = Math.min(this.mass * def.fmax * 9.81, def.power * dmgF / Math.max(aspd, 3)) * this.thr;
    const vmax = (this.reverse ? 30 : def.vmax) / 3.6;
    if (aspd > vmax) F *= Math.max(0, 1 - (aspd - vmax));
    if (this.shiftT > 0) F *= 0.4;
    if (this.reverse) F = -F * 0.45;
    if (this.revOverride) { // coups d'accélérateur à l'arrêt (cinématique)
      F = 0; this.thr = this.revOverride;
      this.rpm += (def.idle + this.revOverride * (def.redline - def.idle) * 0.8 - this.rpm) * Math.min(1, dt * 8);
    }
    // direction
    const maxSteer = def.steer * (1 - 0.74 * clamp(aspd / 42));
    const rate = (1.7 + 1.4 * (1 - clamp(aspd / 30))) * dt;
    this.steer += clamp(inp.steer * maxSteer - this.steer, -rate, rate);
    // freins
    const brakeF = brkIn * this.mass * 9.5;
    const roll = this.thr < 0.02 && brkIn < 0.02 ? this.mass * (aspd < 1.0 ? 5 : 0.3) : 0;
    const wet = this.game.env?.wet || 0, gripMul = 1 - wet * 0.18;
    this.wheels.forEach((w, i) => {
      if (w.front) vc.setWheelSteering(i, this.steer);
      vc.setWheelFrictionSlip(i, def.grip * gripMul * (this.handbrake && !w.front ? 0.55 : 1));
      vc.setWheelSideFrictionStiffness(i, this.handbrake && !w.front ? 0.35 : 1);
      vc.setWheelEngineForce(i, w.drive ? F / this.nDrive : 0);
      let bi = (brakeF + roll) / this.wheels.length;
      if (this.handbrake && !w.front) bi += this.mass * 3.5;
      vc.setWheelBrake(i, bi * dt);
    });
    vc.updateVehicle(dt);
    let contacts = 0; for (let i = 0; i < this.wheels.length; i++) if (vc.wheelIsInContact(i)) contacts++;
    this.onGround = contacts >= 2;
    // traînée, appui, stabilisation anti-retournement
    const vv = _v.length();
    if (vv > 0.5) { const d = this.dragC * vv * vv * dt; b.applyImpulse({ x: -_v.x / vv * d, y: 0, z: -_v.z / vv * d }, true); }
    if (this.onGround) b.applyImpulse({ x: 0, y: -this.mass * 0.0035 * vv * vv * dt, z: 0 }, true);
    const tilt = _r.crossVectors(up, UP), k = this.mass * 14 * dt;
    b.applyTorqueImpulse({ x: tilt.x * k, y: 0, z: tilt.z * k }, true);

    // accélérations, conduite brusque, chocs
    this.accel.copy(_v).sub(this.lastV).divideScalar(dt);
    const right = new THREE.Vector3().crossVectors(fwd, UP);
    const aLong = this.accel.dot(fwd), aLat = this.accel.dot(right);
    if (this.driver && (Math.abs(aLong) > 8.5 || Math.abs(aLat) > 9.5)) this.stats.harsh += dt;
    this.slip = this.onGround ? clamp((Math.abs(aLat) - 7) / 6) * clamp(aspd / 8) + (this.handbrake && aspd > 6 ? 0.6 : 0) : 0;
    const dvh = Math.hypot(_v.x - this.lastV.x, _v.z - this.lastV.z);
    this.noImpactT -= dt;
    if (this.noImpactT <= 0 && dvh > 0.75) {
      const mag = dvh * 3.6; // km/h perdus en un pas
      this.stats.impacts++; this.noImpactT = 0.35;
      const dmg = clamp((dvh - 0.6) * 5, 0.5, 40);
      this.damage = Math.min(100, this.damage + dmg);
      this.deform(_v.clone().sub(this.lastV), dvh);
      this.onImpact?.(this, mag, dmg);
      if (this.driver) this.game.input.rumble(0.25 + mag / 25, 0.4 + mag / 20, 120 + Math.min(500, mag * 25)); // choc ressenti à la manette
    }
    this.lastV.copy(_v);
    // carburant et distance
    const dist = aspd * dt; this.stats.dist += dist;
    if (this.driver) this.fuel = Math.max(0, this.fuel - (dist / 100000) * def.consumption * (0.5 + this.thr * 0.9) - dt * 0.0002);
    if (this.driver) this.stats.maxKmh = Math.max(this.stats.maxKmh, this.kmh);
    this.brakeLamp = (brkIn > 0.05 && aspd > 0.3) || (this.reverse && thrIn > 0.05) ? 1 : 0;
    this.readPose();
    this.carrier?.step(dt); // dépanneuse : treuil + pose du plateau
  }

  // Déformation locale de la carrosserie au point d'impact
  deform(dvWorld, mag) {
    if (mag < 1.0 || !this.paintMeshes?.length) return;
    const dirW = dvWorld.normalize().negate(); // choc venant de cette direction
    const hitW = this.curPos.clone().addScaledVector(dirW, Math.max(this.width, this.def.length) * 0.5);
    hitW.y = this.curPos.y;
    const amt = Math.min(0.14, (mag - 0.8) * 0.035), rad = 0.7 + mag * 0.12;
    const pushW = dirW.clone().negate().multiplyScalar(amt);
    this.mesh.updateMatrixWorld(true);
    for (const o of this.paintMeshes) {
      const inv = o.matrixWorld.clone().invert();
      const hit = hitW.clone().applyMatrix4(inv);
      const s = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
      const push = pushW.clone().transformDirection(inv).multiplyScalar(amt / Math.max(1e-4, s.x));
      const radL = rad / s.x;
      dequantize(o.geometry);
      const pos = o.geometry.attributes.position; let ch = false;
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.getX(i) - hit.x, dy = pos.getY(i) - hit.y, dz = pos.getZ(i) - hit.z, d2 = dx * dx + dy * dy * 0.6 + dz * dz;
        if (d2 > radL * radL) continue;
        const f = (1 - Math.sqrt(d2) / radL) * (0.7 + Math.random() * 0.5);
        pos.setXYZ(i, pos.getX(i) + push.x * f, pos.getY(i) + push.y * f, pos.getZ(i) + push.z * f); ch = true;
      }
      if (ch) { pos.needsUpdate = true; o.geometry.computeVertexNormals(); o.material.roughness = Math.min(0.7, o.material.roughness + 0.04); o.material.clearcoat = Math.max(0.2, o.material.clearcoat - 0.08); }
    }
  }
  repair() {
    this.damage = 0; // (la carrosserie reste marquée : réparation complète prévue avec le garage)
  }

  // ---------- Rendu ----------
  render(alpha, dt) {
    this.mesh.position.lerpVectors(this.prevPos, this.curPos, alpha);
    this.mesh.quaternion.slerpQuaternions(this.prevQuat, this.curQuat, alpha);
    const vc = this.vc, def = this.def;
    this.wheels.forEach((w, i) => {
      const len = this.locked ? def.susp.rest - 0.05 : (vc.wheelSuspensionLength(i) ?? def.susp.rest);
      w.pivot.position.y = w.conY - len + this.bodyY - 9.81 / (4 * def.susp.k);
      w.rot += (this.speed / w.r) * dt * (this.handbrake && !w.front && Math.abs(this.speed) > 1 ? 0 : 1);
      w.pivot.rotation.set(w.rot, w.front ? this.steer : 0, 0, 'YXZ');
    });
    if (this.steerPivot) this.steerPivot.quaternion.setFromAxisAngle(this.steerPivot.userData.axis, this.steer * 7); // volant du modèle
    else {
      if (this.steerWheel === undefined) this.steerWheel = this.visual.getObjectByName('steering') || null;
      if (this.steerWheel) this.steerWheel.rotation.z = -this.steer * 7; // le volant tourne avec les roues
    }
    const night = this.game.env?.night || 0;
    if (this.tailMat) this.tailMat.emissiveIntensity = this.brakeLamp ? 4 : (this.lights ? 1.2 : 0.25);
    if (this.headMat) this.headMat.emissiveIntensity = this.lights ? 6 : 0.15;
    this.headLight.intensity = this.lights ? 900 : 0;
    if (this.sound) this.sound.update(this.rpm, this.thr, !!this.driver, def.idle, def.redline);
  }

  wheelWorld(i) { return this.wheels[i].pivot.getWorldPosition(new THREE.Vector3()); }
  get position() { return this.mesh.position; }
  forward() { return new THREE.Vector3(0, 0, 1).applyQuaternion(this.mesh.quaternion); }
  yaw() { const f = this.forward(); return Math.atan2(f.x, f.z); }
  // Point de sortie côté conducteur (dans le repère monde)
  doorPoint() {
    const side = Math.sign(this.seat.x || 1);
    return new THREE.Vector3(side * (this.width / 2 + 0.75), 0, this.seat.z).applyQuaternion(this.mesh.quaternion).add(this.mesh.position).setY(this.mesh.position.y);
  }
  seatWorld() { return this.seat.clone().add(this.visual.position).applyQuaternion(this.mesh.quaternion).add(this.mesh.position); }
}
