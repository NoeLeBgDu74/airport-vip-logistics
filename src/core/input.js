// Entrées clavier/souris. On lit e.code (position physique) : sur AZERTY, Z/Q/S/D = KeyW/KeyA/KeyS/KeyD.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set(); this.pressed = new Set();
    this.mdx = 0; this.mdy = 0; this.wheel = 0; this.locked = false; this.enabled = true;
    this.sens = 1;
    addEventListener('keydown', e => {
      if (e.repeat) return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && document.activeElement?.tagName !== 'SELECT') e.preventDefault();
      this.down.add(e.code); this.pressed.add(e.code);
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    // souris capturée, OU glisser avec un bouton enfoncé (marche même sans capture du pointeur)
    addEventListener('mousemove', e => { if (this.locked || (e.buttons && e.target === canvas)) { this.mdx += e.movementX; this.mdy += e.movementY; } });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    canvas.addEventListener('click', () => { if (this.wantLock) this.lock(); });
    this.wantLock = false;
  }
  lock() { if (!this.locked) this.canvas.requestPointerLock?.()?.catch?.(() => {}); }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  key(...codes) { return codes.some(c => this.down.has(c)); }
  hit(...codes) { return codes.some(c => this.pressed.has(c)); }
  axis() {
    return {
      x: (this.key('KeyD', 'ArrowRight') ? 1 : 0) - (this.key('KeyA', 'ArrowLeft') ? 1 : 0),
      y: (this.key('KeyW', 'ArrowUp') ? 1 : 0) - (this.key('KeyS', 'ArrowDown') ? 1 : 0),
    };
  }
  mouse() { const d = { x: this.mdx * this.sens, y: this.mdy * this.sens }; this.mdx = 0; this.mdy = 0; return d; }
  endFrame() { this.pressed.clear(); this.wheel = 0; }
}
