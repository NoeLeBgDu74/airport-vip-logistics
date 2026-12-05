// Carte (GPS du HUD + carte plein écran) et calcul d'itinéraire sur le graphe routier
import { L, ROAD_NODES, ROAD_EDGES, ROADS } from '../world/layout.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const adj = {};
for (const [a, b] of ROAD_EDGES) { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }

function nearestNode(p) { let best = null, d = 1e9; for (const [k, v] of Object.entries(ROAD_NODES)) { const dd = dist(p, v); if (dd < d) { d = dd; best = k; } } return best; }
// Itinéraire : liste de points [x,z] du joueur à la cible (Dijkstra)
export function route(from, to) {
  if (dist(from, to) < 60) return [from, to];
  const s = nearestNode(from), t = nearestNode(to);
  const D = { [s]: 0 }, prev = {}, Q = new Set(Object.keys(ROAD_NODES));
  while (Q.size) {
    let u = null; for (const q of Q) if (D[q] !== undefined && (u === null || D[q] < D[u])) u = q;
    if (u === null || u === t) break; Q.delete(u);
    for (const v of adj[u] || []) { const nd = D[u] + dist(ROAD_NODES[u], ROAD_NODES[v]); if (D[v] === undefined || nd < D[v]) { D[v] = nd; prev[v] = u; } }
  }
  const path = []; let c = t; while (c) { path.unshift(ROAD_NODES[c]); c = prev[c]; }
  return [from, ...path, to];
}
export function routeLength(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; }

// Dessin de la carte. o = { cx, cz, scale, rot, w, h, markers:[{x,z,color,label}], player:{x,z,yaw}, route }
export function drawMap(g, o) {
  const { w, h, scale } = o;
  g.save(); g.clearRect(0, 0, w, h);
  g.fillStyle = '#0b1016'; g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2); g.rotate(o.rot || 0); g.scale(scale, scale); g.translate(-o.cx, -o.cz);
  // zones
  g.fillStyle = '#121a22'; g.fillRect(L.fence.x0, L.fence.z0, L.fence.x1 - L.fence.x0, L.fence.z1 - L.fence.z0);
  g.fillStyle = '#26303b'; g.fillRect(-L.runway.len / 2, L.runway.z - L.runway.w / 2, L.runway.len, L.runway.w);
  g.fillStyle = '#1f2832'; g.fillRect(-L.taxiway.len / 2, L.taxiway.z - L.taxiway.w / 2, L.taxiway.len, L.taxiway.w);
  g.fillStyle = '#222c37'; g.fillRect(L.apron.x0, L.apron.z0, L.apron.x1 - L.apron.x0, L.apron.z1 - L.apron.z0);
  g.fillStyle = '#2f3b48'; g.fillRect(-206, -102, 112, 34); g.fillRect(L.hq.x - L.hq.w / 2, L.hq.z - L.hq.d / 2, L.hq.w, L.hq.d);
  g.fillStyle = '#1c2a22'; g.fillRect(L.villa.x - 20, L.villa.z - 32, 80, 64);
  g.fillStyle = 'rgba(47,134,255,.55)'; g.fillRect(L.arrivals.x - L.arrivals.w / 2, L.arrivals.z - L.arrivals.l / 2, L.arrivals.w, L.arrivals.l);
  g.fillStyle = 'rgba(255,122,26,.55)'; g.fillRect(L.reception.x - L.reception.w / 2, L.reception.z - L.reception.l / 2, L.reception.w, L.reception.l);
  // routes
  g.strokeStyle = '#3d4a58'; g.lineCap = 'round';
  for (const [a, b, wd] of ROADS) { const p = ROAD_NODES[a], q = ROAD_NODES[b]; g.lineWidth = wd; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
  g.lineWidth = 11; g.beginPath(); g.arc(L.roundabout.x, L.roundabout.z, L.roundabout.r, 0, 7); g.stroke();
  // avion
  if (o.plane) { g.save(); g.translate(o.plane.x, o.plane.z); g.rotate(-o.plane.yaw); g.fillStyle = '#d6dde6'; g.fillRect(-3.3, -70, 6.6, 70); g.beginPath(); g.moveTo(0, -20); g.lineTo(34, -44); g.lineTo(34, -48); g.lineTo(0, -36); g.lineTo(-34, -48); g.lineTo(-34, -44); g.closePath(); g.fill(); g.restore(); }
  // itinéraire
  if (o.route && o.route.length > 1) {
    g.strokeStyle = '#ff7a1a'; g.lineWidth = Math.max(3, 4 / scale); g.setLineDash([]); g.beginPath();
    o.route.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  }
  for (const m of o.markers || []) {
    g.fillStyle = m.color || '#ff7a1a'; g.beginPath(); g.arc(m.x, m.z, (m.r || 7) / scale, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2 / scale; g.stroke();
    if (m.label && o.labels) { g.save(); g.translate(m.x, m.z); g.rotate(-(o.rot || 0)); g.scale(1 / scale, 1 / scale); g.fillStyle = '#e8edf3'; g.font = '600 12px Bahnschrift, sans-serif'; g.textAlign = 'center'; g.fillText(m.label, 0, -12); g.restore(); }
  }
  if (o.player) {
    g.save(); g.translate(o.player.x, o.player.z); g.rotate(-o.player.yaw); g.scale(1 / scale, 1 / scale);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 11); g.lineTo(7, -7); g.lineTo(0, -3); g.lineTo(-7, -7); g.closePath(); g.fill();
    g.restore();
  }
  g.restore();
}
