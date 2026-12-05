// Personnage jouable : mannequin Mixamo animé (repos/marche/course), contrôleur de personnage Rapier
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { R } from '../core/physics.js';
import { loadGLB } from '../core/assets.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const HEIGHT = 1.78;

// Crée un personnage animé (joueur ou PNJ) avec une teinte de tenue
export async function makeCharacter(colors = { body: 0x1d232b, joints: 0xff7a1a }) {
  const gltf = await loadGLB('assets/models/Xbot.glb');
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    const n = o.material.name || '';
    o.material = o.material.clone();
    if (/Joints/i.test(n)) { o.material.color.set(colors.joints); o.material.metalness = 0.6; o.material.roughness = 0.35; }
    else { o.material.color.set(colors.body); o.material.metalness = 0.15; o.material.roughness = 0.55; }
  });
  // hauteur réelle mesurée sur le squelette (la boîte englobante d'un maillage skinné est trompeuse)
  model.updateMatrixWorld(true);
  let top = null; model.traverse(o => { if (!top && /HeadTop_End/i.test(o.name)) top = o; });
  const h = top ? top.getWorldPosition(new THREE.Vector3()).y : 1.8;
  model.scale.setScalar(HEIGHT / (h > 0.1 ? h : 1.8));
  const root = new THREE.Group(); root.add(model);
  const mixer = new THREE.AnimationMixer(model), actions = {};
  for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
  return { root, model, mixer, actions };
}

export class Player {
  static async create(game) { const p = new Player(game); await p.init(); return p; }
  constructor(game) { this.game = game; this.vel = new THREE.Vector3(); this.facing = 0; this.speed = 0; this.inVehicle = null; this.stepT = 0; this.grounded = true; }
  async init() {
    const c = await makeCharacter({ body: 0x1b2027, joints: 0xff7a1a });
    Object.assign(this, c);
    this.game.scene.add(this.root);
    for (const k of ['idle', 'walk', 'run']) { const a = this.actions[k]; a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); }
    const w = this.game.phys.world;
    this.body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 1, 0));
    this.collider = w.createCollider(R.ColliderDesc.capsule(0.55, 0.32).setTranslation(0, 0.87, 0), this.body);
    const cc = this.cc = w.createCharacterController(0.03);
    cc.setUp({ x: 0, y: 1, z: 0 }); cc.enableAutostep(0.45, 0.2, true); cc.enableSnapToGround(0.5);
    cc.setMaxSlopeClimbAngle(48 * Math.PI / 180); cc.setMinSlopeSlideAngle(60 * Math.PI / 180); cc.setApplyImpulsesToDynamicBodies(true);
    this.pos = new THREE.Vector3();
  }
  setPosition(x, y, z, yaw = this.facing) {
    this.body.setTranslation({ x, y, z }, true); this.body.setNextKinematicTranslation({ x, y, z });
    this.pos.set(x, y, z); this.facing = yaw; this.vel.set(0, 0, 0); this.root.position.copy(this.pos); this.root.rotation.y = yaw;
  }
  setActive(on) { this.collider.setEnabled(on); this.root.visible = on; }

  update(dt, input, camYaw, locked) {
    const ax = locked ? { x: 0, y: 0 } : input.axis();
    const run = input.key('ShiftLeft', 'ShiftRight');
    const len = Math.hypot(ax.x, ax.y);
    const target = len > 0 ? (run ? 5.4 : 1.75) : 0;
    this.speed += (target - this.speed) * Math.min(1, dt * (target > this.speed ? 6 : 10));
    // direction relative à la caméra
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const dir = new THREE.Vector3(fx * ax.y - fz * -ax.x * -1, 0, fz * ax.y + fx * -ax.x * -1);
    dir.set(fx * ax.y + (-fz) * ax.x, 0, fz * ax.y + fx * ax.x);
    if (len > 0) { dir.normalize(); const want = Math.atan2(dir.x, dir.z); let d = want - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); this.facing += d * Math.min(1, dt * 12); }
    const mv = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed * dt);
    if (len === 0) mv.set(0, 0, 0);
    this.vel.y = this.grounded ? -1 : this.vel.y - 18 * dt;
    mv.y = this.vel.y * dt;
    this.cc.computeColliderMovement(this.collider, mv);
    const m = this.cc.computedMovement(); this.grounded = this.cc.computedGrounded();
    const t = this.body.translation();
    const nx = t.x + m.x, ny = Math.max(0, t.y + m.y), nz = t.z + m.z;
    this.body.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    this.pos.set(nx, ny, nz);
    this.root.position.copy(this.pos); this.root.rotation.y = this.facing;
    // mélange d'animations selon la vitesse
    const s = this.speed, wIdle = clamp(1 - s / 1.4), wWalk = s < 1.75 ? clamp(s / 1.4) : clamp(1 - (s - 1.75) / 2.5), wRun = clamp((s - 1.75) / 2.5);
    this.actions.idle.setEffectiveWeight(wIdle); this.actions.walk.setEffectiveWeight(wWalk); this.actions.run.setEffectiveWeight(wRun);
    this.actions.walk.timeScale = clamp(s / 1.6, 0.6, 1.3); this.actions.run.timeScale = clamp(s / 5, 0.7, 1.2);
    this.mixer.update(dt);
    if (s > 0.6) { this.stepT -= dt * (s > 3 ? 2.9 : 1.9); if (this.stepT <= 0) { this.stepT = 1; this.game.audio.footstep(s > 3); } }
  }
}
