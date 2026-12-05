// Fourgon de service NewGen : modèle procédural provisoire (profil extrudé, vitrages, livrée, feux)
import * as THREE from 'three';
import * as T from '../core/textures.js';

export function buildVan(def) {
  const g = new THREE.Group();
  const W = def.width, half = W / 2;
  const paint = new THREE.MeshPhysicalMaterial({ color: def.paint, roughness: 0.35, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1218, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.82 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.15, metalness: 1 });
  // profil latéral (x = longitudinal, y = hauteur)
  const s = new THREE.Shape();
  s.moveTo(-2.92, 0.42); s.lineTo(-2.95, 2.55); s.quadraticCurveTo(-2.9, 2.68, -2.7, 2.68);
  s.lineTo(1.05, 2.66); s.quadraticCurveTo(1.35, 2.62, 1.5, 2.35); s.lineTo(2.2, 1.45);
  s.quadraticCurveTo(2.95, 1.25, 2.98, 0.95); s.lineTo(2.95, 0.42); s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: W - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 10 });
  body.translate(0, 0, -(W - 0.16) / 2); body.rotateY(-Math.PI / 2);
  const bm = new THREE.Mesh(body, paint); bm.name = 'paint'; bm.castShadow = true; g.add(bm);
  // pare-brise + vitres
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, 1.15), glass); ws.position.set(0, 1.92, 1.86); ws.rotation.x = -0.9; g.add(ws);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), glass); sw.position.set(sx * (half + 0.005), 1.98, 0.85); sw.rotation.y = sx * Math.PI / 2; g.add(sw);
    // livrée latérale
    const lt = T.textTexture('NEWGEN', { w: 1024, h: 256, font: '700 120px Bahnschrift, sans-serif', sub: 'VIP LOGISTICS · TRANSPORT DE PRESTIGE', logo: true });
    const lv = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.78), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
    lv.position.set(sx * (half + 0.01), 1.75, -1.25); lv.rotation.y = sx * Math.PI / 2; g.add(lv);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.06), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
    stripe.position.set(sx * (half + 0.012), 1.18, -0.05); stripe.rotation.y = sx * Math.PI / 2; g.add(stripe);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.2), trim); mirror.position.set(sx * (half + 0.16), 1.85, 1.55); g.add(mirror);
  }
  const rearW = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.5, 0.6), glass); rearW.position.set(0, 2.15, -3.04); rearW.rotation.y = Math.PI; g.add(rearW);
  // pare-chocs, calandre
  const bump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.32, 0.3), trim); bump.position.set(0, 0.55, 2.95); g.add(bump);
  const bumpR = bump.clone(); bumpR.position.z = -2.98; g.add(bumpR);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.05), trim); grille.position.set(0, 0.98, 3.0); g.add(grille);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), chrome); badge.position.set(0, 0.98, 3.03); g.add(badge);
  // feux
  const head = new THREE.MeshStandardMaterial({ color: 0xeeeeee, emissive: 0xfff4e0, emissiveIntensity: 0.2, roughness: 0.1 }); head.name = 'head';
  const tail = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a10, emissiveIntensity: 0.4, roughness: 0.3 }); tail.name = 'tail';
  for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), head); h.position.set(sx * 0.72, 1.12, 2.97); h.rotation.x = -0.25; g.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.05), tail); t.position.set(sx * (half - 0.1), 1.5, -3.0); g.add(t);
  }
  g.userData.headMat = head; g.userData.tailMat = tail;
  return g;
}

export function buildWheel(r, width) {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x131313, roughness: 0.92 }));
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, width + 0.02, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa1aa, roughness: 0.25, metalness: 0.9 }));
  const hub = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, r * 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: 0.8, roughness: 0.4 }));
  tire.castShadow = true; w.add(tire, rim, hub);
  return w;
}
