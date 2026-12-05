// Menu principal (au-dessus de la scène 3D animée) : continuer, nouvelle partie, charger, paramètres, crédits
import { SLOTS, readSlot, lastSlot, newProfile, deleteSlot } from '../core/save.js';
import { fmtMoney, stars } from './hud.js';
import { LOGO_SVG } from '../core/textures.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const date = t => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export class Menu {
  constructor(game) { this.game = game; this.el = document.getElementById('menu'); }
  show() {
    const last = lastSlot(), ls = last >= 0 ? readSlot(last) : null;
    this.el.innerHTML = `<div class="vignette"></div>
      <div class="brand"><div class="t1">AIRPORT VIP</div><div class="t2">LOGISTICS</div><div class="by">${LOGO_SVG}<span>UN JEU NEWGEN STUDIO</span></div></div>
      <nav>
        <button class="mbtn" id="mCont" ${ls ? '' : 'disabled'}>Continuer ${ls ? `<small>${esc(ls.company)} · ${date(ls.saved)}</small>` : '<small>aucune sauvegarde</small>'}</button>
        <button class="mbtn" id="mNew">Nouvelle partie</button>
        <button class="mbtn" id="mLoad">Charger</button>
        <button class="mbtn" id="mSet">Paramètres</button>
        <button class="mbtn" id="mCred">Crédits</button>
      </nav>
      <div class="sub" id="mSub"></div>
      <div class="foot"><span>NEWGEN STUDIO · VERSION JOUABLE 0.1</span><span>USAGE PERSONNEL · © 2026 NEWGEN STUDIO</span></div>`;
    this.el.classList.remove('hidden');
    const btns = [...this.el.querySelectorAll('.mbtn')];
    btns.forEach((b, i) => { setTimeout(() => b.classList.add('in'), 500 + i * 130); b.addEventListener('mouseenter', () => !b.disabled && this.game.audio.hover()); b.addEventListener('click', () => this.game.audio.click()); });
    const $ = id => this.el.querySelector('#' + id);
    $('mCont').onclick = () => ls && this.game.startGame(readSlot(last), last);
    $('mNew').onclick = () => this.newGame();
    $('mLoad').onclick = () => this.load();
    $('mSet').onclick = () => this.settings();
    $('mCred').onclick = () => this.credits();
  }
  hide() { this.el.classList.add('hidden'); this.el.innerHTML = ''; }
  sub(html) { const s = this.el.querySelector('#mSub'); s.innerHTML = `<div class="panel" style="padding:24px 26px">${html}</div>`; s.querySelectorAll('button').forEach(b => { b.addEventListener('mouseenter', () => this.game.audio.hover()); b.addEventListener('click', () => this.game.audio.click()); }); return s; }
  slotHTML(i) {
    const s = readSlot(i);
    return s ? `<div class="slot" data-slot="${i}"><div class="n">${i + 1}</div><div class="d"><b>${esc(s.company)}</b>${fmtMoney(s.money)} · ${stars(s.reputation)} · ${Object.values(s.completed).reduce((a, c) => a + c.count, 0)} contrat(s) · ${date(s.saved)}</div></div>`
      : `<div class="slot empty" data-slot="${i}"><div class="n">${i + 1}</div><div class="d"><b>Emplacement libre</b>Nouvelle entreprise</div></div>`;
  }
  newGame() {
    const s = this.sub(`<h2>Nouvelle partie</h2><p class="muted">Choisissez un emplacement de sauvegarde. Un emplacement occupé sera remplacé.</p>
      ${Array.from({ length: SLOTS }, (_, i) => this.slotHTML(i)).join('')}
      <h3>Nom de votre entreprise</h3><input id="cName" maxlength="32" value="NewGen VIP Logistics" style="width:100%;padding:11px 12px;background:#0c0f13;border:1px solid rgba(255,255,255,.15);color:#fff;font:15px var(--disp);border-radius:3px">`);
    s.querySelectorAll('[data-slot]').forEach(el => el.onclick = () => {
      const i = +el.dataset.slot; if (readSlot(i) && !confirm('Remplacer la sauvegarde de l’emplacement ' + (i + 1) + ' ?')) return;
      const name = (s.querySelector('#cName').value || '').trim() || 'NewGen VIP Logistics';
      deleteSlot(i); this.game.startGame(newProfile(name), i);
    });
  }
  load() {
    const s = this.sub(`<h2>Charger une partie</h2>${Array.from({ length: SLOTS }, (_, i) => this.slotHTML(i)).join('')}`);
    s.querySelectorAll('[data-slot]').forEach(el => el.onclick = () => { const i = +el.dataset.slot, p = readSlot(i); if (p) this.game.startGame(p, i); });
  }
  settings() {
    const s = this.sub(this.game.panels.settingsHTML(this.game.settings));
    this.game.panels.bindSettings(s);
  }
  credits() {
    this.sub(`<h2>Crédits</h2>
      <p><b style="font:700 16px var(--disp);letter-spacing:.2em">NEWGEN STUDIO</b><br><span class="muted">Conception, direction artistique et développement</span></p>
      <h3>Technologies</h3><p class="muted">Three.js (MIT) · Rapier physics (Apache 2.0) · Web Audio API</p>
      <h3>Modèles 3D</h3><p class="muted">« Ferrari 458 Italia » par vicent091036 (Sketchfab, CC-BY 4.0) — Ferrari 458 Spider du contrat et voitures exposées.<br>Mannequin « X Bot » (Mixamo / Adobe, via les exemples three.js).<br>Ciel HDRI « Venice Sunset » (Poly Haven, CC0).<br>Avion cargo, fourgon, bâtiments : modèles procéduraux NewGen (provisoires).</p>
      <h3>Son</h3><p class="muted">Moteurs : boucles enregistrées « racing car engine sound loops » par domasx2 (OpenGameArt, CC0). Ambiance, musique et jingle synthétisés en temps réel. Annonces : synthèse vocale du système.</p>
      <p class="muted">Détail complet : ASSETS_CREDITS.md</p>`);
  }
}
