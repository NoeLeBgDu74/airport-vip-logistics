// Aides de construction : géométries avec UV à l'échelle, regroupement statique par matériau (peu d'appels de rendu)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Boîte dont les UV suivent les dimensions réelles (1 répétition = `uv` mètres)
export function boxGeo(w, h, d, uv = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (uv) {
    const a = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; a.setXY(i, a.getX(i) * dims[f][0] / uv, a.getY(i) * dims[f][1] / uv); }
  }
  return g;
}
export function place(g, x, y, z, ry = 0, rx = 0, rz = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  return g.applyMatrix4(m);
}

// Regroupe des géométries par matériau puis fusionne : idéal pour le décor statique
export class Batch {
  constructor() { this.map = new Map(); }
  add(geo, mat) {
    if (!this.map.has(mat)) this.map.set(mat, []);
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    this.map.get(mat).push(g);
    return g;
  }
  build(parent, { cast = true, receive = true } = {}) {
    const out = [];
    for (const [mat, list] of this.map) {
      const merged = mergeGeometries(list, false); if (!merged) continue;
      const m = new THREE.Mesh(merged, mat); m.castShadow = cast && !mat.transparent; m.receiveShadow = receive; m.matrixAutoUpdate = false; m.updateMatrix();
      parent.add(m); out.push(m);
    }
    this.map.clear(); return out;
  }
}

// Ruban plat entre deux points (routes, voies de circulation, lignes) posé à la hauteur y
export function strip(x1, z1, x2, z2, width, y = 0.02) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const g = new THREE.PlaneGeometry(width, len); g.rotateX(-Math.PI / 2);
  const yaw = Math.atan2(x2 - x1, z2 - z1);
  return { geo: place(g, (x1 + x2) / 2, y, (z1 + z2) / 2, yaw), len, yaw };
}
export function plane(w, d, x, z, y = 0.01, uv = 0) {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  if (uv) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * w / uv, a.getY(i) * d / uv); }
  return place(g, x, y, z);
}
export const mat = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const emissive = (color, k = 1) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: k, roughness: 0.4 });
