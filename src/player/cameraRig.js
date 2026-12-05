// Caméras : 3e personne, 1re personne, poursuite extérieure, habitacle. Transitions fluides + anticollision.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class CameraRig {
  constructor(camera, phys) {
    this.cam = camera; this.phys = phys;
    this.yaw = Math.PI; this.pitch = -0.18; this.dist = 4.2; this.carDist = 7;
    this.footMode = 'tps'; this.carMode = 'chase'; this.mode = 'foot-tps';
    this.blendT = 1; this.fromPos = new THREE.Vector3(); this.fromQuat = new THREE.Quaternion();
    this.orbitYaw = 0; this.idleT = 0; this.carYawS = 0; this.lookYaw = 0; this.lookPitch = 0;
    this.active = true;
  }
  setMode(m, instant = false) {
    if (m === this.mode) return;
    this.fromPos.copy(this.cam.position); this.fromQuat.copy(this.cam.quaternion);
    this.blendT = instant ? 1 : 0; this.mode = m;
    this.lookYaw = 0; this.lookPitch = 0;
  }
  toggleView(inCar) {
    if (inCar) { this.carMode = this.carMode === 'chase' ? 'interior' : 'chase'; this.setMode('car-' + this.carMode); }
    else { this.footMode = this.footMode === 'tps' ? 'fps' : 'tps'; this.setMode('foot-' + this.footMode); }
  }
  // Évite que la caméra traverse les murs (rayon depuis la cible)
  clip(from, to, exclude) {
    const d = to.clone().sub(from), len = d.length(); if (len < 0.01) return to;
    d.divideScalar(len);
    const hit = this.phys.ray(from, d, len, exclude);
    return hit !== null ? from.clone().addScaledVector(d, Math.max(0.3, hit - 0.25)) : to;
  }

  update(dt, mouse, wheel, ctx) {
    if (!this.active) return;
    const cam = this.cam, pos = new THREE.Vector3(), quat = new THREE.Quaternion();
    if (ctx.vehicle) {
      const v = ctx.vehicle, vq = v.mesh.quaternion, vp = v.mesh.position;
      if (this.mode === 'car-chase') {
        if (Math.abs(mouse.x) + Math.abs(mouse.y) > 0) { this.orbitYaw -= mouse.x * 0.003; this.pitch = clamp(this.pitch - mouse.y * 0.003, -0.9, 0.35); this.idleT = 1.6; }
        this.idleT -= dt; if (this.idleT < 0) { this.orbitYaw *= Math.exp(-dt * 2.2); this.pitch += (-0.16 - this.pitch) * Math.min(1, dt * 1.5); }
        this.carDist = clamp(this.carDist + wheel * 0.6, 4.5, 14);
        const cy = v.yaw() + (v.reverse && v.speed < -2 ? Math.PI : 0);
        this.carYawS += angDiff(cy, this.carYawS) * (1 - Math.exp(-dt * 3.5));
        const yaw = this.carYawS + this.orbitYaw, look = vp.clone().add(new THREE.Vector3(0, 1.1, 0));
        const d = this.carDist + Math.min(2, Math.abs(v.speed) * 0.04);
        const off = new THREE.Vector3(-Math.sin(yaw) * Math.cos(this.pitch), -Math.sin(this.pitch) + 0.22, -Math.cos(yaw) * Math.cos(this.pitch)).multiplyScalar(d);
        pos.copy(this.clip(look, look.clone().add(off), v.body));
        const m = new THREE.Matrix4().lookAt(pos, look, new THREE.Vector3(0, 1, 0)); quat.setFromRotationMatrix(m);
        cam.fov += (62 + Math.min(14, Math.abs(v.speed) * 0.22) - cam.fov) * Math.min(1, dt * 3);
      } else { // habitacle
        this.lookYaw = clamp(this.lookYaw - mouse.x * 0.0028, -2.2, 2.2); this.lookPitch = clamp(this.lookPitch - mouse.y * 0.0028, -0.7, 0.5);
        if (Math.abs(mouse.x) < 0.01) this.lookYaw *= Math.exp(-dt * 0.6);
        pos.copy(v.seatWorld());
        quat.copy(vq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.lookPitch - 0.06, this.lookYaw + Math.PI, 0, 'YXZ')));
        // la caméra three regarde vers -Z : on la retourne pour regarder vers l'avant du véhicule (+Z)
        cam.fov += (68 - cam.fov) * Math.min(1, dt * 4);
      }
    } else if (ctx.player) {
      this.yaw -= mouse.x * 0.0028; this.pitch = clamp(this.pitch - mouse.y * 0.0028, -1.2, 0.9);
      const p = ctx.player.pos;
      if (this.mode === 'foot-fps') {
        pos.set(p.x, p.y + 1.66, p.z).addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 0.12);
        quat.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
      } else {
        this.dist = clamp(this.dist + wheel * 0.4, 2, 9);
        const look = new THREE.Vector3(p.x, p.y + 1.55, p.z);
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        look.addScaledVector(right, 0.45);
        const off = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(this.dist);
        pos.copy(this.clip(look, look.clone().add(off), ctx.player.body));
        quat.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
      }
      cam.fov += (60 - cam.fov) * Math.min(1, dt * 4);
    }
    if (this.blendT < 1) {
      this.blendT = Math.min(1, this.blendT + dt / 0.75);
      const k = ease(this.blendT);
      cam.position.lerpVectors(this.fromPos, pos, k); cam.quaternion.slerpQuaternions(this.fromQuat, quat, k);
    } else { cam.position.copy(pos); cam.quaternion.copy(quat); }
    cam.near = this.mode === 'car-interior' || this.mode === 'foot-fps' ? 0.05 : 0.1;
    cam.updateProjectionMatrix();
  }
  // yaw de la caméra (pour orienter les déplacements à pied)
  get moveYaw() { return this.yaw; }
}
