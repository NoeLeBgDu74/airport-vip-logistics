// Physique Rapier : monde, pas fixe, aides pour colliders statiques, lancer de rayon caméra
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

export let R = null;
export async function initRapier() { await RAPIER.init(); R = RAPIER; return R; }

export class Physics {
  constructor() {
    this.world = new R.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.step = 1 / 60; this.acc = 0;
    this.fixed = this.world.createRigidBody(R.RigidBodyDesc.fixed());
  }
  // Boîte statique (centre, demi-tailles, rotation Y optionnelle)
  box(x, y, z, hx, hy, hz, yaw = 0, body = this.fixed) {
    const d = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.8);
    if (yaw) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); d.setRotation(q); }
    return this.world.createCollider(d, body);
  }
  boxQ(pos, half, quat, body = this.fixed) {
    return this.world.createCollider(R.ColliderDesc.cuboid(half.x, half.y, half.z).setTranslation(pos.x, pos.y, pos.z).setRotation(quat).setFriction(0.9), body);
  }
  cyl(x, y, z, hh, r) { return this.world.createCollider(R.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z), this.fixed); }
  // Rayon : renvoie la distance du premier obstacle (en ignorant un corps rigide)
  ray(from, dir, max, excludeBody) {
    const ray = new R.Ray(from, dir);
    const hit = this.world.castRay(ray, max, true, undefined, undefined, undefined, excludeBody);
    return hit ? hit.timeOfImpact : null;
  }
}
