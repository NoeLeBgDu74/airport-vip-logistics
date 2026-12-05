// HUD discret : objectif, chrono, argent, réputation, notifications, invite d'interaction, GPS, tableau de bord véhicule
import { drawMap, route, routeLength } from './map.js';
import { PAD_GLYPH } from '../core/input.js';

const $ = id => document.getElementById(id);
export const fmtMoney = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('fr-FR') + ' €';
export const stars = (v, max = 5) => { let s = ''; for (let i = 1; i <= max; i++) s += v >= i ? '★' : v >= i - 0.5 ? '⯪' : '☆'; return s; };
export const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export class HUD {
  constructor(game) {
    this.game = game; this.root = $('hud');
    this.gps = $('gpsCanvas').getContext('2d'); this.routeT = 0; this.route = null;
    this.lastMoney = null;
  }
  show(on) { this.root.classList.toggle('hidden', !on); }
  // l'appareil a changé (clavier ↔ manette) : on réécrit les aides affichées
  deviceChanged(d, connected) {
    if (this._obj) this.setObjective(...this._obj);
    this._keys = null;
    if ($('helpCard')) { this.toggleHelp(!!this.game.current, d === 'pad'); this.toggleHelp(!!this.game.current, d === 'pad'); }
    if (connected && d === 'pad' && this.game.state === 'play') this.notify('🎮 Manette détectée', 'Les aides affichent maintenant les boutons de la manette. Croix bas : toutes les commandes.');
  }
  setObjective(text, sub = '') { this._obj = [text, sub]; $('objText').textContent = text; $('objSub').textContent = sub; $('objective').style.display = text ? '' : 'none'; }
  setTimer(sec, limit) {
    const el = $('objTimer');
    if (sec == null) { el.textContent = ''; return; }
    const left = limit - sec; el.textContent = (left >= 0 ? 'TEMPS RESTANT ' : 'RETARD +') + fmtTime(Math.abs(left)); el.classList.toggle('late', left < 0);
  }
  notify(title, text, kind = '') {
    const n = document.createElement('div'); n.className = 'notif ' + kind; n.innerHTML = `<b>${title}</b>${text}`;
    $('notifs').prepend(n); this.game.audio[kind === 'money' ? 'cash' : 'notify']();
    setTimeout(() => n.classList.add('out'), 5200); setTimeout(() => n.remove(), 5800);
    const all = $('notifs').children; if (all.length > 4) all[all.length - 1].remove();
  }
  get pad() { return this.game.input.usingPad; }
  // texte des objectifs : les touches citées deviennent les boutons de la manette quand on joue avec
  padText(t) {
    if (!t || !this.pad) return t;
    return t.replace(/\(F\)/g, '(B)').replace(/\bF pour/g, 'B pour').replace(/· E\b/g, '· A').replace(/\bE à/g, 'A à').replace(/\(E\)/g, '(A)')
      .replace(/\bG pour/g, 'Y pour').replace(/\bTab\b/g, 'View').replace(/frein à main/g, 'frein à main (X)');
  }
  // l'appareil a changé (clavier ↔ manette) : on réécrit les aides affichées
  deviceChanged(d, connected) {
    if (this._obj) this.setObjective(...this._obj);
    this._keys = null;
    if ($('helpCard')) { this.toggleHelp(!!this.game.current, d === 'pad'); this.toggleHelp(!!this.game.current, d === 'pad'); }
    if (connected && d === 'pad' && this.game.state === 'play') this.notify('🎮 Manette détectée', 'Les aides affichent maintenant les boutons de la manette. Croix bas : toutes les commandes.');
  }
  setObjective(text, sub = '') { this._obj = [text, sub]; $('objText').textContent = this.padText(text); $('objSub').textContent = this.padText(sub); $('objective').style.display = text ? '' : 'none'; }
  prompt(label, key = 'E') {
    const p = $('prompt');
    if (!label) { p.classList.add('hidden'); return; }
    p.classList.remove('hidden'); const k = this.pad ? (PAD_GLYPH[key] || key) : key;
    $('promptKey').textContent = k; $('promptKey').className = this.pad ? 'pad pad-' + k : ''; $('promptText').textContent = label;
  }
  keyCaps(list, pad) { return list.map(k => `<kbd class="${pad ? 'pad pad-' + k : ''}">${k}</kbd>`).join(''); }
  keys(rows, pad) {
    const html = rows.map(([kb, gp, txt]) => this.keyCaps(pad ? gp : kb, pad) + txt).join('');
    if (this._keys !== html) { $('keysHint').innerHTML = html; this._keys = html; }
  }
  // Fiche d'aide complète (H / croix bas) : tout ce qu'on peut faire, avec l'appareil utilisé
  toggleHelp(inCar, pad) {
    let el = $('helpCard');
    if (el) { el.remove(); return; }
    el = document.createElement('div'); el.id = 'helpCard';
    const row = (kb, gp, t) => `<tr><td>${this.keyCaps(pad ? gp : kb, pad)}</td><td>${t}</td></tr>`;
    el.innerHTML = `<h3>${pad ? '🎮 Commandes manette' : '⌨️ Commandes clavier / souris'}</h3>
      <table><tr><th colspan="2">À pied</th></tr>
      ${row(['Z', 'Q', 'S', 'D'], ['Stick G'], 'Se déplacer')}${row(['Souris'], ['Stick D'], 'Regarder autour')}${row(['Maj'], ['L3'], 'Courir')}
      ${row(['E'], ['A'], 'Interagir (parler, inspecter, rampes, sangles, treuil)')}${row(['F'], ['B'], 'Monter / descendre d’un véhicule')}
      ${row(['G'], ['Y'], 'Appeler le fourgon')}${row(['V'], ['RB'], 'Changer de vue')}
      <tr><th colspan="2">En véhicule</th></tr>
      ${row(['Z'], ['RT'], 'Accélérer (dosable à la gâchette)')}${row(['S'], ['LT'], 'Freiner, puis marche arrière à l’arrêt')}
      ${row(['Q', 'D'], ['Stick G'], 'Diriger')}${row(['Espace'], ['X'], 'Frein à main')}${row(['L'], ['LB'], 'Phares')}${row(['R'], ['R3'], 'Redresser le véhicule')}
      <tr><th colspan="2">Menus</th></tr>
      ${row(['Tab'], ['View ⧉'], 'Tablette (contrats, flotte, employés, carte)')}${row(['Échap'], ['Menu ☰'], 'Pause')}
      ${pad ? row(['—'], ['Croix', 'A', 'B'], 'Choisir, valider, retour') : ''}
      </table>
      <p>Charger une voiture sur la remorque : baissez les rampes (${pad ? 'A' : 'E'} à l’arrière), montez-la au pas, sortez, puis sanglez-la (${pad ? 'A' : 'E'} sur le côté).</p>
      <p class="muted">${pad ? 'Clavier' : 'Manette'} : les aides changent automatiquement dès que vous l’utilisez. ${pad ? '▼' : 'H'} pour fermer.</p>`;
    this.root.appendChild(el);
  }

  update(dt) {
    const g = this.game, p = g.profile; if (!p) return;
    if (this.lastMoney !== p.money) { $('moneyVal').textContent = fmtMoney(p.money); this.lastMoney = p.money; }
    $('repVal').textContent = stars(p.reputation) + '  ' + g.env.clockString();
    const v = g.current;
    $('dash').classList.toggle('hidden', !v);
    this.root.classList.toggle('fps', g.rig.mode === 'foot-fps');
    if (v) {
      $('dashName').textContent = v.name + (v.placeholder || v.def.procedural ? ' · provisoire' : '');
      $('spdVal').textContent = Math.round(v.kmh);
      $('gearVal').textContent = v.reverse ? 'R' : v.kmh < 1 && v.thr < 0.05 ? 'N' : v.gear;
      $('fuelBar').style.width = (v.fuel / v.def.fuel * 100) + '%';
      $('fuelBar').style.background = v.fuel / v.def.fuel < 0.15 ? 'var(--bad)' : '';
      const health = 100 - v.damage; $('dmgBar').style.width = health + '%';
      $('dmgBar').style.background = health < 50 ? 'var(--bad)' : health < 85 ? 'var(--orange)' : 'var(--good)';
      $('icoLights').classList.toggle('on', v.lights); $('icoHB').classList.toggle('on', v.handbrake);
      $('icoCam').textContent = g.rig.carMode === 'chase' ? 'VUE EXT.' : 'VUE INT.'; $('icoCam').classList.add('on');
    }
    // GPS (orienté selon le cap)
    const me = g.focusPos(), yaw = v ? v.yaw() : g.rig.yaw + Math.PI;
    const target = g.missions.target();
    this.routeT -= dt;
    if (target && this.routeT <= 0) { this.route = route([me.x, me.z], [target.x, target.z]); this.routeT = 0.5; }
    if (!target) this.route = null;
    const plane = g.plane ? { x: g.plane.group.position.x, z: g.plane.group.position.z, yaw: g.plane.group.rotation.y } : null;
    drawMap(this.gps, { w: 220, h: 220, cx: me.x, cz: me.z, scale: v && v.kmh > 60 ? 0.55 : 0.85, rot: yaw - Math.PI, player: { x: me.x, z: me.z, yaw }, route: this.route, plane, markers: target ? [{ x: target.x, z: target.z, color: '#ff7a1a' }] : [] });
    $('gpsDist').textContent = target && this.route ? Math.round(routeLength(this.route)) + ' m' : '';
  }
}
