// Textures procédurales (canvas) : asphalte, béton, herbe, marquages, façades, tôle, panneaux, logo NewGen
import * as THREE from 'three';

let maxAniso = 8;
export function setAniso(r) { maxAniso = r.capabilities.getMaxAnisotropy(); }
const rnd = (a, b) => a + Math.random() * (b - a);

export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
export function tex(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function speckle(g, w, h, n, cols, smin = 1, smax = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = rnd(smin, smax); g.fillRect(Math.random() * w, Math.random() * h, s, s); }
}
const memo = {};
const once = (k, f) => memo[k] || (memo[k] = f());

export const asphaltCanvas = () => once('asph', () => canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#2b2e32'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 26000, ['#25282c', '#33373c', '#3b3f44', '#202326', '#45494e'], 1, 2.2);
  g.globalAlpha = 0.07; for (let i = 0; i < 40; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#666'; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(20, 90), rnd(10, 50), rnd(0, 3), 0, 7); g.fill(); }
  g.globalAlpha = 0.35; g.strokeStyle = '#18191b'; g.lineWidth = 1;
  for (let i = 0; i < 8; i++) { g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += rnd(-18, 18); y += rnd(-18, 18); g.lineTo(x, y); } g.stroke(); }
}));
export const roughCanvas = () => once('rough', () => canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#a0a0a0', '#e0e0e0', '#b4b4b4'], 1, 2);
}));
export function asphalt(rx, ry) {
  return new THREE.MeshStandardMaterial({ map: tex(asphaltCanvas(), rx, ry), roughnessMap: tex(roughCanvas(), rx, ry, false), roughness: 0.92, metalness: 0, color: 0xffffff });
}
// Dalles béton de l'aire de trafic avec joints et taches
export const concreteCanvas = () => once('conc', () => canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#8f9296'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 18000, ['#86898d', '#999ca0', '#a3a6aa', '#7e8185'], 1, 2);
  g.globalAlpha = 0.12; for (let i = 0; i < 30; i++) { g.fillStyle = Math.random() < 0.6 ? '#3a3a3a' : '#c0c0c0'; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(10, 70), rnd(8, 40), rnd(0, 3), 0, 7); g.fill(); }
  g.globalAlpha = 0.9; g.strokeStyle = '#55585c'; g.lineWidth = 3;
  for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * w / 2, 0); g.lineTo(k * w / 2, h); g.moveTo(0, k * h / 2); g.lineTo(w, k * h / 2); g.stroke(); }
}));
export function concrete(rx, ry, tint = 0xffffff) {
  return new THREE.MeshStandardMaterial({ map: tex(concreteCanvas(), rx, ry), roughnessMap: tex(roughCanvas(), rx * 2, ry * 2, false), roughness: 0.85, color: tint });
}
export const grassCanvas = () => once('grass', () => canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#4c6a33'; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.18; for (let i = 0; i < 70; i++) { g.fillStyle = ['#3d5a28', '#5d7a3c', '#6b7f45', '#44612d'][i % 4]; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(20, 110), rnd(20, 80), 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; speckle(g, w, h, 30000, ['#3f5c2a', '#577539', '#62803f', '#4a6a30', '#6e8a4a'], 1, 2.5);
}));
export function grass(rx, ry) { return new THREE.MeshStandardMaterial({ map: tex(grassCanvas(), rx, ry), roughness: 1, color: 0xffffff }); }

// Route : asphalte + lignes de rive + axe discontinu (texture répétée sur la longueur)
export const roadCanvas = () => once('road', () => canvas(256, 512, (g, w, h) => {
  g.drawImage(asphaltCanvas(), 0, 0, 256, 512);
  g.fillStyle = '#e9e9e2'; g.fillRect(10, 0, 5, h); g.fillRect(w - 15, 0, 5, h);
  g.fillRect(w / 2 - 3, 20, 6, 200); g.fillRect(w / 2 - 3, 276, 6, 200);
}));
export function roadMat(len, width) {
  const m = new THREE.MeshStandardMaterial({ map: tex(roadCanvas(), 1, len / 24), roughnessMap: tex(roughCanvas(), 1, len / 12, false), roughness: 0.9 });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; return m;
}

// Façade vitrée / béton avec carte émissive (fenêtres allumées la nuit)
export function facade(kind = 'office', seed = 0) {
  const key = 'fac' + kind + seed;
  return once(key, () => {
    let lit = [];
    const colorC = canvas(256, 256, (g, w, h) => {
      const glass = kind === 'glass';
      g.fillStyle = glass ? '#3a4d5e' : kind === 'white' ? '#e9e6df' : '#9a9a96'; g.fillRect(0, 0, w, h);
      const cols = 4, rows = 4, pw = w / cols, ph = h / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = c * pw, y = r * ph;
        if (glass) {
          const gr = g.createLinearGradient(x, y, x + pw, y + ph); gr.addColorStop(0, '#5f7f99'); gr.addColorStop(0.5, '#2b3d4d'); gr.addColorStop(1, '#6d8ca5');
          g.fillStyle = gr; g.fillRect(x + 2, y + 2, pw - 4, ph - 6); g.fillStyle = '#1b2228'; g.fillRect(x, y + ph - 6, pw, 6);
        } else {
          g.fillStyle = '#2d3a46'; g.fillRect(x + pw * 0.15, y + ph * 0.2, pw * 0.7, ph * 0.55);
          g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + pw * 0.15, y + ph * 0.2, pw * 0.7, 4);
        }
        lit.push([x, y, pw, ph, Math.random() < 0.45]);
      }
    });
    const emC = canvas(256, 256, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
      for (const [x, y, pw, ph, on] of lit) if (on) { g.fillStyle = ['#ffd9a0', '#fff1d6', '#cfe4ff'][(x + y) % 3 | 0]; g.fillRect(x + pw * 0.15, y + ph * 0.2, pw * 0.7, ph * 0.55); }
    });
    return { color: colorC, emissive: emC };
  });
}
export function facadeMat(kind, sx, sy) {
  const f = facade(kind);
  return new THREE.MeshStandardMaterial({
    map: tex(f.color, sx, sy), emissiveMap: tex(f.emissive, sx, sy), emissive: 0xffffff, emissiveIntensity: 0,
    roughness: kind === 'glass' ? 0.15 : 0.7, metalness: kind === 'glass' ? 0.6 : 0.05,
  });
}
export const corrugatedCanvas = () => once('corr', () => canvas(256, 256, (g, w, h) => {
  for (let x = 0; x < w; x++) { const v = 150 + Math.sin(x / w * Math.PI * 32) * 30; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x, 0, 1, h); }
  g.globalAlpha = 0.08; speckle(g, w, h, 3000, ['#000', '#fff'], 1, 3);
}));
export function corrugated(rx, ry, tint = 0xffffff) { return new THREE.MeshStandardMaterial({ map: tex(corrugatedCanvas(), rx, ry), color: tint, roughness: 0.55, metalness: 0.5 }); }

// Panneau texte (enseignes, marquages)
export function textTexture(text, { w = 1024, h = 256, bg = 'transparent', color = '#fff', font = '700 120px Bahnschrift, Segoe UI, sans-serif', align = 'center', sub = null, subColor = '#7db6ff', logo = false } = {}) {
  const c = canvas(w, h, (g) => {
    if (bg !== 'transparent') { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    let x = align === 'center' ? w / 2 : h * 0.3;
    if (logo) { drawLogo(g, h * 0.12, h * 0.12, h * 0.76); x = h * 1.05; }
    g.fillStyle = color; g.font = font; g.textAlign = logo ? 'left' : align; g.textBaseline = 'middle';
    g.fillText(text, x, sub ? h * 0.4 : h / 2);
    if (sub) { g.fillStyle = subColor; g.font = font.replace(/\d+px/, m => (parseInt(m) * 0.38 | 0) + 'px').replace('700', '400'); g.fillText(sub, x, h * 0.76); }
  });
  return tex(c);
}
// Logo NewGen dessiné sur canvas : hexagone + N en deux biseaux + étincelle orange
export function drawLogo(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const px = 50 + Math.cos(a) * 46, py = 50 + Math.sin(a) * 46; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.stroke();
  const gr = g.createLinearGradient(0, 20, 0, 80); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#7db6ff'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(30, 74); g.lineTo(30, 26); g.lineTo(42, 26); g.lineTo(42, 52); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(70, 26); g.lineTo(70, 74); g.lineTo(58, 74); g.lineTo(58, 48); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(30, 26); g.lineTo(42, 26); g.lineTo(70, 74); g.lineTo(58, 74); g.closePath(); g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(78, 22, 5, 0, 7); g.fill();
  g.restore();
}
export const LOGO_SVG = `<svg viewBox="0 0 100 100"><defs><linearGradient id="lgF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#7db6ff"/></linearGradient></defs>
<polygon points="89.8,73 50,96 10.2,73 10.2,27 50,4 89.8,27" fill="none" stroke="#fff" stroke-width="4"/>
<path d="M30 74V26h12v26z M70 26v48H58V48z" fill="url(#lgF)"/><path d="M30 26h12l28 48H58z" fill="url(#lgF)" opacity=".85"/><circle cx="78" cy="22" r="5" fill="#ff7a1a"/></svg>`;
