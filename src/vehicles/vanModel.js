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
  g.add(buildCab(def, half, trim, chrome));
  return g;
}

// Habitacle (visible en vue intérieure) : la coque extérieure n'a qu'une face, on voit donc à travers depuis
// l'intérieur ; on referme la cabine sans boucher les vitres (pare-brise z 1.45→2.2, vitres latérales z 0.28→1.43, y 1.62→2.34)
// inner = true : pour un modèle 3D qui a déjà sa carrosserie (Sprinter GLB) : uniquement ce qui est DANS l'habitacle
export function buildCab(def, half, trim, inner = false) {
  const c = new THREE.Group(); c.name = 'cab';
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.85 });
  const liner = new THREE.MeshStandardMaterial({ color: 0x5b5f66, roughness: 0.95 });
  const seatM = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.9 });
  const screen = new THREE.MeshStandardMaterial({ color: 0x0a1626, emissive: 0x2f86ff, emissiveIntensity: 0.35, roughness: 0.2 });
  const box = (w, h, d, x, y, z, m = dark, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; c.add(b); return b; };
  const iw = half * 2 - 0.12;
  box(iw, 0.06, 1.9, 0, 0.62, 1.15);                          // plancher
  if (!inner) box(iw, 0.04, 1.2, 0, 2.6, 0.85, liner);                    // pavillon
  if (!inner) box(iw, 0.26, 0.5, 0, 2.5, 1.55, liner, 0.35);              // haut de pare-brise
  if (inner) box(iw * 0.92, 0.4, 0.26, 0, 1.3, 1.62); else box(iw, 0.42, 0.62, 0, 1.3, 1.8); // tableau de bord (raccourci dans le Sprinter : sinon il traverse le capot)
  if (inner) box(iw * 0.92, 0.04, 0.26, 0, 1.51, 1.62, dark, -0.12); else box(iw, 0.05, 0.6, 0, 1.53, 1.85, dark, -0.12); // dessus de planche
  box(0.42, 0.18, 0.08, 0.45, 1.52, 1.56);                    // bloc compteurs
  box(0.3, 0.17, 0.02, -0.05, 1.43, 1.5, screen);             // écran central
  box(iw, 1.0, 0.04, 0, 1.15, 0.2, liner);                    // cloison basse
  if (!inner) box(iw, 0.62, 0.04, 0, 2.3, 0.2, liner);                    // cloison haute
  if (!inner) box(iw * 0.5, 0.25, 0.03, 0, 1.78, 0.22, trim);             // vitre de cloison (teintée)
  for (const sx of [-1, 1]) {
    const x = sx * (half - 0.04);
    if (!inner) box(0.05, 1.0, 1.75, x, 1.12, 1.1);                       // contre-porte
    if (!inner) box(0.05, 0.3, 1.2, x, 2.47, 0.85, liner);                // au-dessus des vitres
    if (!inner) box(0.07, 0.75, 0.12, x, 2.0, 0.24);                      // montant B
    if (!inner) box(0.08, 1.05, 0.1, x * 0.985, 1.98, 1.78, dark, -0.9);  // montant A
    if (!inner) box(0.07, 0.78, 0.42, x, 1.98, 1.62);                     // custode avant
    // sièges
    box(0.5, 0.14, 0.5, sx * 0.45, 0.98, 0.72, seatM);
    box(0.5, 0.75, 0.12, sx * 0.45, 1.42, 0.42, seatM, -0.18);
    box(0.3, 0.2, 0.1, sx * 0.45, 1.92, 0.36, seatM, -0.18);
  }
  // volant côté conducteur (+X = gauche du véhicule)
  const wheel = new THREE.Group(); wheel.name = 'steering';
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 32), dark); wheel.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16).rotateX(Math.PI / 2), dark); wheel.add(hub);
  for (const a of [0, 2.1, -2.1]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.025, 0.02), dark); sp.position.set(Math.cos(a - Math.PI / 2) * 0.09, Math.sin(a - Math.PI / 2) * 0.09, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp); }
  wheel.position.set(0.45, 1.56, 1.38); wheel.rotation.x = -0.45; c.add(wheel);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4).rotateX(Math.PI / 2 - 0.45), dark); col.position.set(0.45, 1.47, 1.57); c.add(col);
  return c;
}

export function buildWheel(r, width) {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x131313, roughness: 0.92 }));
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, width + 0.02, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa1aa, roughness: 0.25, metalness: 0.9 }));
  const hub = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, r * 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: 0.8, roughness: 0.4 }));
  tire.castShadow = true; w.add(tire, rim, hub);
  return w;
}
