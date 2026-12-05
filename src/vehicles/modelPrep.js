// Préparation automatique d'un modèle de voiture GLB venu d'horizons différents (Sketchfab, échelles et axes variés) :
//  1. retire les décors parasites (sol, socle) en se basant sur la répartition des sommets ;
//  2. oriente (avant = +Z), met à l'échelle (longueur réelle), pose au sol et centre ;
//  3. repère les 4 roues par la géométrie (points de contact au sol) et DÉCOUPE leurs triangles
//     dans les maillages, même quand les 4 roues sont fusionnées avec la carrosserie → elles tournent et braquent ;
//  4. trouve le volant (par nom) et le monte sur un pivot qui tourne autour de la colonne de direction.
import * as THREE from 'three';

const _v = new THREE.Vector3();

function meshList(root) { const a = []; root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position) a.push(o); }); return a; }

// percentiles robustes des sommets (en espace monde)
function robustBox(meshes, lo = 0.004, hi = 0.996) {
  const xs = [], ys = [], zs = [];
  for (const m of meshes) {
    const p = m.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 4000));
    for (let i = 0; i < p.count; i += step) { _v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); xs.push(_v.x); ys.push(_v.y); zs.push(_v.z); }
  }
  const q = (a, t) => { a.sort((u, v) => u - v); return a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * t)))]; };
  return new THREE.Box3(new THREE.Vector3(q(xs, lo), q(ys, 0.0005), q(zs, lo)), new THREE.Vector3(q(xs, hi), q(ys, 0.9995), q(zs, hi)));
}

export function prepareModel(scene, spec) {
  const root = new THREE.Group(), wrap = new THREE.Group();
  wrap.add(scene); root.add(wrap); root.updateMatrixWorld(true);
  // 1. décor parasite : maillages qui débordent largement de la silhouette « robuste » de la voiture
  let meshes = meshList(scene);
  const core = robustBox(meshes), cs = core.getSize(new THREE.Vector3()), grow = cs.clone().multiplyScalar(0.35);
  const big = core.clone().expandByVector(grow);
  for (const m of meshes) {
    const b = new THREE.Box3().setFromObject(m);
    if (!big.containsBox(b) && (b.getSize(_v).x > cs.x * 1.3 || _v.z > cs.z * 1.3 || _v.y > cs.y * 1.6)) m.visible = false, m.userData.junk = true;
    if (spec.hide && spec.hide.test(m.name + ' ' + (m.material?.name || ''))) m.visible = false, m.userData.junk = true;
  }
  meshes = meshes.filter(m => !m.userData.junk);
  for (const m of meshList(scene)) if (m.userData.junk) m.parent.remove(m);
  // 2. orientation + échelle + pose au sol
  let box = robustBox(meshes, 0.001, 0.999); let size = box.getSize(new THREE.Vector3());
  let yaw = size.x > size.z ? -Math.PI / 2 : 0;
  if (spec.flip) yaw += Math.PI;
  wrap.rotation.y = yaw; root.updateMatrixWorld(true);
  box = robustBox(meshes, 0.001, 0.999); size = box.getSize(new THREE.Vector3());
  const s = spec.length / size.z; wrap.scale.setScalar(s); root.updateMatrixWorld(true);
  box = robustBox(meshes, 0.001, 0.999); const c = box.getCenter(new THREE.Vector3());
  wrap.position.set(-c.x, -box.min.y, -c.z); root.updateMatrixWorld(true);
  box = robustBox(meshes, 0.0005, 0.9995); size = box.getSize(new THREE.Vector3());
  const width = size.x, height = size.y, L = size.z;

  // 3. roues : points de contact au sol → centre et largeur du pneu, par quadrant
  const r = spec.wheelR || 0.35, contact = [[], [], [], []]; // fl, fr, rl, rr  (gauche = +X)
  const qi = (x, z) => (z > 0 ? 0 : 2) + (x > 0 ? 0 : 1);
  for (const m of meshes) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (_v.y < 0.035 && Math.abs(_v.x) > width * 0.18 && Math.abs(_v.z) > L * 0.12) contact[qi(_v.x, _v.z)].push([_v.x, _v.z]);
    }
  }
  const wheels = [];
  let okWheels = contact.every(a => a.length >= 3);
  if (okWheels) {
    for (let q = 0; q < 4; q++) {
      const a = contact[q]; let x0 = Infinity, x1 = -Infinity, zs = 0;
      for (const [x, z] of a) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); zs += z; }
      const cz = zs / a.length, side = q % 2 === 0 ? 1 : -1;
      // pneu : du flanc intérieur au flanc extérieur (+ jante et disque côté intérieur)
      const outer = side > 0 ? x1 : x0, tw = Math.max(0.2, Math.min(0.38, x1 - x0));
      const cx = outer - side * tw / 2;
      wheels.push({ q, cx, cz, r, xin: outer - side * (tw + 0.14), xout: outer + side * 0.04 });
    }
    // contrôle : empattement / voie plausibles
    const wb = wheels[0].cz - wheels[2].cz, tr = wheels[0].cx - wheels[1].cx;
    if (!(wb > L * 0.45 && wb < L * 0.75 && tr > width * 0.6)) okWheels = false;
  }
  const pivots = [];
  if (okWheels) {
    for (const w of wheels) { const p = new THREE.Group(); p.position.set(w.cx, w.r, w.cz); root.add(p); w.pivot = p; p.updateMatrixWorld(true); }
    const inWheel = (x, y, z) => {
      for (const w of wheels) {
        const lo = Math.min(w.xin, w.xout), hi = Math.max(w.xin, w.xout);
        if (x >= lo && x <= hi && (y - w.r) ** 2 + (z - w.cz) ** 2 <= (w.r * 1.03) ** 2) return w.q;
      }
      return -1;
    };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), cc = new THREE.Vector3();
    for (const m of meshes) {
      if (Array.isArray(m.material)) continue; // multi-matériaux : on ne découpe pas
      const g = m.geometry, p = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : p.count;
      const parts = [[], [], [], []], keep = []; let any = false;
      for (let t = 0; t < n; t += 3) {
        const i0 = idx ? idx[t] : t, i1 = idx ? idx[t + 1] : t + 1, i2 = idx ? idx[t + 2] : t + 2;
        a.fromBufferAttribute(p, i0).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(p, i1).applyMatrix4(m.matrixWorld); cc.fromBufferAttribute(p, i2).applyMatrix4(m.matrixWorld);
        const q0 = inWheel(a.x, a.y, a.z);
        if (q0 >= 0 && inWheel(b.x, b.y, b.z) === q0 && inWheel(cc.x, cc.y, cc.z) === q0) { parts[q0].push(i0, i1, i2); any = true; }
        else keep.push(i0, i1, i2);
      }
      if (!any) continue;
      const mk = list => { const ng = new THREE.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]); ng.setIndex(list); ng.groups = []; ng.computeBoundingSphere(); return ng; };
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      for (let q = 0; q < 4; q++) {
        if (!parts[q].length) continue;
        const wm = new THREE.Mesh(mk(parts[q]), mat); wm.castShadow = true; wm.name = 'wheelpart';
        root.updateMatrixWorld(true);
        wm.matrix.copy(m.matrixWorld); wm.matrix.decompose(wm.position, wm.quaternion, wm.scale); // en espace racine (racine à l'origine)
        root.add(wm); wheels[q].pivot.attach(wm);
      }
      if (keep.length) { m.geometry = mk(keep); } else m.visible = false;
    }
    for (const w of wheels) pivots.push({ x: w.cx, z: w.cz, r: w.r, pivot: w.pivot });
  }

  // 4. volant
  let steer = null, seat = null;
  const steerRe = spec.steerName || /steering_?wheel|^steer$|steer_|_steer|geo_steer|volant|wheel_?steer/i;
  // candidats : d'abord les noms explicites (« steering wheel », « volant »), puis les autres ; on garde le premier plausible
  const cands = [];
  scene.traverse(o => { if (steerRe.test(o.name) && !/box|column|colonne|pod|link|rack|arm|knuckle/i.test(o.name)) cands.push(o); });
  cands.sort((a, b) => (/steering_?wheel|volant|^steer$/i.test(b.name) ? 1 : 0) - (/steering_?wheel|volant|^steer$/i.test(a.name) ? 1 : 0));
  // plausibilité : dans l'habitacle, de la taille d'un volant
  const plaus = o => { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); return s.length() < 1.2 && s.length() > 0.2 && c.y > 0.4 && c.y < height && Math.abs(c.z) < L * 0.4; };
  steer = cands.find(plaus) || null;
  if (steer) {
    const sb = new THREE.Box3().setFromObject(steer), sc = sb.getCenter(new THREE.Vector3());
    const pv = new THREE.Group(); pv.position.copy(sc); root.add(pv); pv.updateMatrixWorld(true);
    // pièces du même volant découpé en plusieurs objets (même famille de nom, à moins de 25 cm du centre)
    const isAnc = (a, b) => { for (let q = b; q; q = q.parent) if (q === a) return true; return false; };
    const parts = [steer, ...cands.filter(o => o !== steer && !isAnc(o, steer) && !isAnc(steer, o) && new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).distanceTo(sc) < 0.25)];
    for (const o of parts) if (!parts.some(q => q !== o && isAnc(q, o))) pv.attach(o);
      pv.userData.axis = new THREE.Vector3(0, 0.42, -1).normalize(); // colonne : du volant vers le conducteur
    steer = pv; seat = new THREE.Vector3(sc.x, sc.y + (spec.headUp ?? 0.27), sc.z - (spec.headBack ?? 0.5));
  }
  if (!seat) seat = spec.seat ? new THREE.Vector3(...spec.seat) : new THREE.Vector3(0.36, height * 0.8, -L * 0.05);

  // 5. matériaux : peinture, verres, feux
  const paintMeshes = []; let headMat = null, tailMat = null; const repl = new Map(); // matériaux propres à CETTE instance (le GLB est en cache)
  const paintRe = spec.paintRe || /paint|body_?col|carpaint|coloured|colou?r_m|car_body/i;
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((mt, k) => {
      const n = (mt.name || '') + ' ' + o.name;
      // couleurs imposées par matériau (modèles dont les couleurs d'origine sont perdues)
      const mc = spec.matColors && Object.entries(spec.matColors).find(([re]) => new RegExp(re).test(mt.name || ''));
      if (mc && !repl.has(mt)) { const o2 = mc[1], nm = new THREE.MeshPhysicalMaterial({ color: o2.c, metalness: o2.m ?? 0, roughness: o2.r ?? 0.6, transparent: (o2.o ?? 1) < 1, opacity: o2.o ?? 1, clearcoat: o2.cc ?? 0 }); repl.set(mt, nm); }
      if (mc) { const nm = repl.get(mt); if (Array.isArray(o.material)) o.material[k] = nm; else o.material = nm; return; }
      if ((spec.paintMats && spec.paintMats.includes(mt.name)) || (!spec.paintMats && paintRe.test(mt.name || ''))) {
        if (!mt.userData.isPaint && !repl.has(mt)) { const nm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: mt.map || null, metalness: 0.7, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: mt.normalMap || null }); nm.userData.isPaint = true; nm.name = mt.name; repl.set(mt, nm); }
        const nm = repl.get(mt) || mt; if (Array.isArray(o.material)) o.material[k] = nm; else o.material = nm;
        if (!paintMeshes.includes(o)) { paintMeshes.push(o); o.geometry = o.geometry.clone(); } // géométrie propre : déformable aux chocs
      } else if (!tailMat && /tail|rear_?light|brake_?l|stop/i.test(n)) { tailMat = mt.clone(); tailMat.emissive = new THREE.Color(0xff1508); tailMat.emissiveIntensity = 0.3; if (Array.isArray(o.material)) o.material[k] = tailMat; else o.material = tailMat; }
      else if (!headMat && /head_?l|front_?light|headlight|projector/i.test(n)) { headMat = mt.clone(); headMat.emissive = new THREE.Color(0xfff4e6); headMat.emissiveIntensity = 0.15; if (Array.isArray(o.material)) o.material[k] = headMat; else o.material = headMat; }
    });
  });
  return { root, wheels: pivots, steer, seat, width, height, length: L, paintMeshes, headMat, tailMat };
}
