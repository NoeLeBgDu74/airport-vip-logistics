// Transforme le camion caisse (GLB réel « LCT 3000 ») en dépanneuse plateau. On découpe la caisse et les
// portes arrière du modèle, puis on monte sur le châssis un plateau basculant fabriqué en code
// (longerons, plancher alu, treuil, feux), qui s'incline jusqu'au sol pour charger.
import * as THREE from 'three';
import { Carrier } from './carrier.js';

// supprime de chaque maillage visé les triangles entièrement situés derrière zMax (repère racine du modèle)
export function cutBox(root, re, zMax, yMin = -1e9, skip = new Set()) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  root.traverse(o => {
    if (!o.isMesh || !re.test(o.name)) return;
    for (let q = o; q; q = q.parent) if (skip.has(q)) return; // pièces de roue
    const g = o.geometry, pos = g.attributes.position;
    inv.copy(root.matrixWorld).invert().multiply(o.matrixWorld);
    const idx = g.index ? g.index.array : Array.from({ length: pos.count }, (_, i) => i), keep = [];
    // triangle retiré si son centre est derrière zMax, qu'il est au-dessus de yMin et qu'il ne déborde pas
    // beaucoup vers l'avant (grands panneaux de caisse qui touchent la cabine)
    const P = i => v.fromBufferAttribute(pos, i).applyMatrix4(inv).clone();
    for (let t = 0; t < idx.length; t += 3) {
      const a = P(idx[t]), b = P(idx[t + 1]), c = P(idx[t + 2]);
      const cz = (a.z + b.z + c.z) / 3, mz = Math.max(a.z, b.z, c.z), my = Math.min(a.y, b.y, c.y);
      if (cz < zMax && mz < zMax + 0.35 && my > yMin) continue;
      keep.push(a, b, c);
    }
    const ng = g.clone(); ng.setIndex(keep); o.geometry = ng;
  });
}

// plateau + basculement ; renvoie l'objet Carrier du véhicule
export function buildFlatbed(veh, spec) {
  const { z0, z1, top, w } = spec; // avant / arrière du plateau, hauteur du plancher (sol = 0), largeur
  const L = z0 - z1, off = veh.visual.position.y; // le visuel est décalé de -bodyY (+ affaissement)
  const steel = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.5, metalness: 0.7 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xa8aeb5, roughness: 0.35, metalness: 0.9 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.45 });
  const pivot = new THREE.Group(); pivot.position.set(0, top - 0.12, z0 - 0.4); veh.visual.add(pivot); // articulation du plateau
  const deck = new THREE.Group(); deck.position.set(0, 0.12, -(z0 - 0.4) + (z0 + z1) / 2); pivot.add(deck);
  const box = (bw, bh, bd, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; deck.add(b); return b; };
  box(w, 0.06, L, 0, -0.03, 0, alu);                                   // plancher
  for (const sx of [-1, 1]) { box(0.12, 0.2, L, sx * (w / 2 - 0.06), -0.14, 0, steel); box(0.05, 0.12, L, sx * (w / 2 + 0.01), 0.04, 0, alu); }
  for (let k = -3; k <= 3; k++) box(w - 0.1, 0.06, 0.06, 0, -0.2, k * L / 7, steel);
  box(w - 0.2, 0.7, 0.08, 0, 0.35, L / 2 - 0.05, steel);                 // ridelle avant (protège la cabine)
  box(0.5, 0.26, 0.32, 0, 0.13, L / 2 - 0.3, orange);                  // treuil
  const tail = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a10, emissiveIntensity: 0.4 });
  for (const sx of [-1, 1]) box(0.22, 0.1, 0.05, sx * (w / 2 - 0.25), -0.12, -L / 2 - 0.02, tail);
  veh.tailMat2 = tail;
  // angle de basculement : l'arrière du plateau vient toucher le sol
  const tilt = Math.asin(Math.min(0.9, (top - 0.05) / (z0 - 0.4 - z1)));
  const apply = t => { pivot.rotation.x = -tilt * t; deck.position.z = -(z0 - 0.4) + (z0 + z1) / 2 - 0.6 * t; };
  // collision du plateau (en position route)
  const W = veh.game.phys.world, R = veh.game.phys.R || null;
  return { apply, carrier: new Carrier(veh.game, veh, { deckY: top - veh.bodyY, spotZ: (z0 + z1) / 2 + 0.1, rearZ: z1, reach: 1.0, pitch: 0.2, dur: 7,
    stopped: () => veh.kmh < 1, onAnim: apply }) };
}
