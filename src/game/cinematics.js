// Séquences cinématiques : plans caméra interpolés, bandes noires, sous-titres, profondeur de champ, passables (Espace/Échap)
import * as THREE from 'three';

const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const val = (v, t) => typeof v === 'function' ? v(t) : v;

export class Cinematics {
  constructor(game) {
    this.game = game; this.active = null;
    this.box = document.getElementById('letterbox'); this.cap = document.getElementById('cineCaption');
  }
  get playing() { return !!this.active; }
  // shots : [{ dur, from:[pos,look], to:[pos,look] | pos(t), look(t), fov, caption, sub, dof, onStart, onUpdate(t,dt) }]
  play(shots, { onSkip } = {}) {
    return new Promise(res => {
      this.active = { shots, i: -1, t: 0, res, onSkip };
      this.box.classList.add('on'); this.next();
    });
  }
  next() {
    const a = this.active; a.i++; a.t = 0;
    if (a.i >= a.shots.length) return this.end(false);
    const s = a.shots[a.i];
    this.cap.classList.remove('on');
    if (s.caption) { setTimeout(() => { if (this.active && this.active.shots[this.active.i] === s) { this.cap.innerHTML = (s.sub ? `<small>${s.sub}</small>` : '') + s.caption; this.cap.classList.add('on'); } }, 450); }
    this.game.engine.setDOF(!!s.dof, s.dof?.focus || 10, s.dof?.aperture || 0.0015);
    s.onStart?.();
  }
  skip() { if (!this.active) return; this.active.onSkip?.(); this.end(true); }
  end(skipped) {
    const a = this.active; if (!a) return; this.active = null;
    this.box.classList.remove('on'); this.cap.classList.remove('on');
    this.game.engine.setDOF(false);
    a.res(skipped);
  }
  update(dt) {
    const a = this.active; if (!a) return;
    const s = a.shots[a.i]; a.t += dt;
    const k = Math.min(1, a.t / s.dur), e = s.linear ? k : ease(k), cam = this.game.engine.camera;
    let pos, look;
    if (s.pos) { pos = val(s.pos, e); look = val(s.look, e); }
    else { pos = new THREE.Vector3().lerpVectors(val(s.from[0], e), val(s.to[0], e), e); look = new THREE.Vector3().lerpVectors(val(s.from[1], e), val(s.to[1], e), e); }
    cam.position.copy(pos); cam.lookAt(look);
    if (s.fov) { cam.fov = Array.isArray(s.fov) ? s.fov[0] + (s.fov[1] - s.fov[0]) * e : s.fov; cam.updateProjectionMatrix(); }
    if (s.dof) this.game.engine.bokeh.uniforms.focus.value = s.dof.track ? cam.position.distanceTo(look) : s.dof.focus;
    s.onUpdate?.(k, dt);
    if (a.t >= s.dur) this.next();
  }
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
