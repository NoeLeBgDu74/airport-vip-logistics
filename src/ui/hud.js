// HUD discret : objectif, chrono, argent, réputation, notifications, invite d'interaction, GPS, tableau de bord véhicule
import { drawMap, route, routeLength } from './map.js';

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
  setObjective(text, sub = '') { $('objText').textContent = text; $('objSub').textContent = sub; $('objective').style.display = text ? '' : 'none'; }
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
  prompt(label, key = 'E') {
    const p = $('prompt');
    if (!label) { p.classList.add('hidden'); return; }
    p.classList.remove('hidden'); $('promptKey').textContent = key; $('promptText').textContent = label;
  }
  keys(html) { if (this._keys !== html) { $('keysHint').innerHTML = html; this._keys = html; } }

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
