// Entrées clavier/souris + manette (Gamepad API, disposition standard Xbox/PlayStation). On lit e.code (position physique) : sur AZERTY, Z/Q/S/D = KeyW/KeyA/KeyS/KeyD.
// Boutons de la manette (disposition standard) → touches du jeu
const PAD_MAP = { 0: 'KeyE', 1: 'KeyF', 2: 'Space', 3: 'KeyG', 4: 'KeyL', 5: 'KeyV', 8: 'Tab', 9: 'Escape', 10: 'ShiftLeft', 11: 'KeyR', 12: 'PadUp', 13: 'PadDown', 14: 'PadLeft', 15: 'PadRight' };
// libellés affichés selon l'appareil utilisé
export const PAD_GLYPH = { E: 'A', F: 'B', Espace: 'X', G: 'Y', L: 'LB', V: 'RB', Tab: 'View ⧉', 'Échap': 'Menu ☰', Maj: 'L3', R: 'R3', H: '▼' };

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set(); this.pressed = new Set();
    this.mdx = 0; this.mdy = 0; this.wheel = 0; this.locked = false; this.enabled = true;
    this.sens = 1;
    addEventListener('keydown', e => {
      if (e.repeat) return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && document.activeElement?.tagName !== 'SELECT') e.preventDefault();
      this.down.add(e.code); this.pressed.add(e.code); this.setDevice('kb');
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    // souris capturée, OU glisser avec un bouton enfoncé (marche même sans capture du pointeur)
    addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.setDevice('kb'); if (this.locked || (e.buttons && e.target === canvas)) { this.mdx += e.movementX; this.mdy += e.movementY; } });
    // manette
    this.device = 'kb'; this.onDevice = null; this.padDown = new Set(); this.padPrev = new Set();
    this.pad = { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 }; this.padName = '';
    addEventListener('gamepadconnected', e => { this.padName = e.gamepad.id; this.setDevice('pad', true); });
    addEventListener('gamepaddisconnected', () => { this.padDown.clear(); this.pad = { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 }; this.setDevice('kb', true); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    canvas.addEventListener('click', () => { if (this.wantLock) this.lock(); });
    this.wantLock = false;
  }
  lock() { if (!this.locked) this.canvas.requestPointerLock?.()?.catch?.(() => {}); }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  setDevice(d, force) { if (this.device === d && !force) return; this.device = d; this.onDevice?.(d, force); }
  get usingPad() { return this.device === 'pad'; }
  // À appeler une fois par image : lit la manette et la traduit en touches virtuelles + axes analogiques
  poll(dt) {
    const gp = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected);
    this.padPrev = this.padDown; this.padDown = new Set();
    if (!gp) return;
    const dz = (v, z = 0.16) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z);
    const b = i => gp.buttons[i]?.pressed, bv = i => gp.buttons[i]?.value || 0, a = i => gp.axes[i] || 0;
    const P = this.pad; P.lx = dz(a(0)); P.ly = dz(a(1)); P.rx = dz(a(2), 0.12); P.ry = dz(a(3), 0.12); P.lt = bv(6) < 0.04 ? 0 : bv(6); P.rt = bv(7) < 0.04 ? 0 : bv(7);
    for (const [i, code] of Object.entries(PAD_MAP)) if (b(+i)) this.padDown.add(code);
    // stick gauche utilisé comme flèches dans les menus
    if (P.ly < -0.6) this.padDown.add('NavUp'); if (P.ly > 0.6) this.padDown.add('NavDown');
    if (P.lx < -0.6) this.padDown.add('NavLeft'); if (P.lx > 0.6) this.padDown.add('NavRight');
    for (const c of this.padDown) if (!this.padPrev.has(c)) this.pressed.add(c);
    const active = this.padDown.size || P.lx || P.ly || P.rx || P.ry || P.lt || P.rt;
    if (active) this.setDevice('pad');
    // stick droit = caméra (comme la souris)
    this.mdx += P.rx * 900 * dt; this.mdy += P.ry * 650 * dt;
  }
  // vibration (si la manette la gère) : strong = gros moteur, weak = petit moteur, 0..1
  rumble(strong, weak, ms = 200) {
    if (this.device !== 'pad' || this.noRumble) return;
    const gp = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected);
    gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch?.(() => {});
  }
  key(...codes) { return codes.some(c => this.down.has(c) || this.padDown.has(c)); }
  hit(...codes) { return codes.some(c => this.pressed.has(c)); }
  axis() {
    const kx = (this.key('KeyD', 'ArrowRight') ? 1 : 0) - (this.key('KeyA', 'ArrowLeft') ? 1 : 0);
    const ky = (this.key('KeyW', 'ArrowUp') ? 1 : 0) - (this.key('KeyS', 'ArrowDown') ? 1 : 0);
    return { x: kx || this.pad.lx, y: ky || -this.pad.ly };
  }
  // commandes de conduite analogiques (gâchettes, stick)
  drive() {
    const P = this.pad;
    return {
      throttle: Math.max(this.key('KeyW', 'ArrowUp') ? 1 : 0, P.rt),
      brake: Math.max(this.key('KeyS', 'ArrowDown') ? 1 : 0, P.lt),
      steer: ((this.key('KeyA', 'ArrowLeft') ? 1 : 0) - (this.key('KeyD', 'ArrowRight') ? 1 : 0)) || -Math.sign(P.lx) * Math.pow(Math.abs(P.lx), 1.4),
    };
  }
  mouse() { const d = { x: this.mdx * this.sens, y: this.mdy * this.sens }; this.mdx = 0; this.mdy = 0; return d; }
  endFrame() { this.pressed.clear(); this.wheel = 0; }
}
