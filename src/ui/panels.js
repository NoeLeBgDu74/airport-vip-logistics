// Panneaux : tablette entreprise (tableau de bord, contrats, garage, employés, carte), pause, paramètres,
// dialogues, fiches d'inspection, résultats de mission.
import { fmtMoney, stars, fmtTime } from './hud.js';
import { FLEET, ROLES, PERSONAL, crewStatus, hire, fire, buy, sell, buyPersonal, sellPersonal } from '../game/fleet.js';
import { MISSIONS, isUnlocked } from '../game/missionsData.js';
import { CATALOG } from '../vehicles/catalog.js';
import { LOGO_SVG } from '../core/textures.js';
import { drawMap } from './map.js';
import { L, SITES } from '../world/layout.js';

const ov = () => document.getElementById('overlay');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Panels {
  constructor(game) { this.game = game; this.open = null; }
  close() { ov().classList.add('hidden'); ov().innerHTML = ''; this.open = null; this.game.onPanelClosed?.(); }
  show(html, kind) { ov().innerHTML = html; ov().classList.remove('hidden'); this.open = kind; this.openedAt = performance.now(); this.bindSounds(); this.game.input.unlock(); }
  bindSounds() { ov().querySelectorAll('button').forEach(b => { b.addEventListener('mouseenter', () => this.game.audio.hover()); b.addEventListener('click', () => this.game.audio.click()); }); }

  // ---------- Tablette entreprise ----------
  tablet(tab = 'dash') {
    const tabs = [['dash', 'Tableau de bord'], ['contracts', 'Contrats'], ['fleet', 'Flotte'], ['staff', 'Employés'], ['garage', 'Garage'], ['map', 'Carte']];
    this.show(`<div class="panel tablet"><header><div class="lg">${LOGO_SVG}<span>${esc(this.game.profile.company.toUpperCase())}</span></div>
      <nav>${tabs.map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</nav>
      <button class="btn close" id="tClose">Fermer · Tab</button></header><div class="body" id="tBody"></div></div>`, 'tablet');
    ov().querySelectorAll('[data-tab]').forEach(b => b.onclick = () => this.tablet(b.dataset.tab));
    document.getElementById('tClose').onclick = () => this.close();
    const body = document.getElementById('tBody'), p = this.game.profile, m = this.game.missions;
    if (tab === 'dash') {
      const done = Object.values(p.completed).reduce((s, c) => s + c.count, 0);
      body.innerHTML = `<div class="kpis">
        <div class="kpi"><span>Trésorerie</span><b>${fmtMoney(p.money)}</b></div>
        <div class="kpi"><span>Chiffre d'affaires</span><b>${fmtMoney(p.revenue)}</b></div>
        <div class="kpi"><span>Dépenses</span><b>${fmtMoney(p.expenses)}</b></div>
        <div class="kpi"><span>Salaires versés</span><b>${fmtMoney(p.salaries)}</b></div>
        <div class="kpi"><span>Réputation</span><b style="color:var(--orange)">${stars(p.reputation)}</b></div>
        <div class="kpi"><span>Contrats actifs</span><b>${m.active ? 1 : 0}</b></div>
        <div class="kpi"><span>Contrats terminés</span><b>${done}</b></div>
        <div class="kpi"><span>Flotte · Employés</span><b>${1 + (p.fleet?.length || 0)} · ${p.employees.length}</b></div></div>
        <h3>Dernières opérations</h3>
        <table class="list"><tr><th>Opération</th><th style="text-align:right">Montant</th></tr>
        ${p.ledger.slice(0, 8).map(l => `<tr><td>${esc(l.label)}</td><td style="text-align:right;color:${l.amount >= 0 ? 'var(--good)' : 'var(--bad)'}">${fmtMoney(l.amount)}</td></tr>`).join('') || '<tr><td class="muted" colspan="2">Aucune opération pour l’instant.</td></tr>'}</table>
        ${p.ratings.length ? `<h3>Avis clients</h3><p class="muted">Moyenne : ${(p.ratings.reduce((a, b) => a + b, 0) / p.ratings.length).toFixed(1)} / 5 sur ${p.ratings.length} prestation(s).</p>` : ''}`;
    } else if (tab === 'contracts') {
      body.innerHTML = MISSIONS.map((ms, i) => {
        const c = p.completed[ms.id], act = m.active?.id === ms.id, open = isUnlocked(p, i), site = SITES[ms.site];
        return `<div class="contract ${open ? '' : 'locked'}"><div class="id">${ms.id}</div><div class="info"><b>${esc(ms.title)}</b>
          ${open ? `<span class="tag blue">Disponible</span>` : `<span class="tag">Verrouillé · réussissez ${MISSIONS[i - 1].id}</span>`}${c?.count ? `<span class="tag orange">Réussi ×${c.count} · ${stars(c.bestStars)}</span>` : c?.attempts ? `<span class="tag">Échoué ×${c.attempts}</span>` : ''}
          <p>${esc(ms.brief)}</p><p class="muted">Départ : ${esc(site.name)} · Arrivée : ${esc(SITES[ms.dest]?.name || '—')} · Délai : ${fmtTime(ms.timeLimit)} · Difficulté ${'◆'.repeat(ms.difficulty)}${ms.zeroDamage ? ' · zéro dommage' : ''}${ms.night ? ' · de nuit' : ''}</p></div>
          <div class="meta">Récompense<br><b>${fmtMoney(ms.reward)}</b><br>${open ? (act ? `<button class="btn" id="abandon">Abandonner</button>` : `<button class="btn primary" data-accept="${ms.id}" ${m.active ? 'disabled' : ''}>Accepter</button>`) : ''}</div></div>`;
      }).join('');
      body.querySelectorAll('[data-accept]').forEach(b => b.onclick = () => { this.close(); m.accept(b.dataset.accept); });
      const ab = document.getElementById('abandon'); if (ab) ab.onclick = () => { this.close(); m.abandon(); };
    } else if (tab === 'garage') {
      const rows = p.vehicles.map(id => { const d = CATALOG[id]; return `<tr><td><b>${esc(d.name)}</b><br><span class="muted">${esc(d.placeholderNote || '')}</span></td><td>Service</td><td>${fmtMoney(d.value)}</td><td>Siège NewGen</td></tr>`; });
      const mc = this.game.missionCar;
      if (mc) rows.push(`<tr><td><b>${esc(mc.name)}</b> <span class="tag orange">Client</span><br><span class="muted">${esc(mc.placeholder ? mc.def.placeholderNote : '')}</span></td><td>En mission</td><td>${fmtMoney(mc.def.value)}</td><td>État ${Math.round(100 - mc.damage)} %</td></tr>`);
      body.innerHTML = `<table class="list"><tr><th>Véhicule</th><th>Usage</th><th>Valeur</th><th>Statut</th></tr>${rows.join('')}</table>
        <p class="muted" style="margin-top:12px">Votre fourgon tracte une remorque porte-voiture. Les moyens de transport supplémentaires s’achètent dans l’onglet Flotte.</p>`;
    } else if (tab === 'fleet') {
      const st = crewStatus(p);
      const owned = st.map(({ f, ok, need }, i) => { const F = FLEET[f.type]; return `<tr><td>${F.icon} <b>${esc(F.name)}</b></td>
        <td>${ok ? `<span class="tag blue">En service</span> ${Math.round(f.hAcc / F.trip * 100)} %` : `<span class="tag">À l’arrêt · équipage : ${Object.entries(need).map(([r, n]) => n + ' × ' + ROLES[r].name).join(', ')}</span>`}</td>
        <td>${f.trips} trajet(s) · ${fmtMoney(f.earned)}</td><td><button class="btn" data-sell="${i}">Revendre ${fmtMoney(FLEET[f.type].price * 0.6)}</button></td></tr>`; }).join('');
      const shop = Object.entries(FLEET).map(([k, F]) => { const lock = p.reputation < F.rep; return `<div class="contract ${lock ? 'locked' : ''}"><div class="id" style="font-size:28px">${F.icon}</div><div class="info"><b>${esc(F.name)}</b>
        ${lock ? `<span class="tag">Réputation ${F.rep.toFixed(1)} ★ requise</span>` : ''}<p>${esc(F.desc)}</p>
        <p class="muted">${F.cap} voiture(s) · trajet ${F.trip} h · ≈ ${fmtMoney(F.revenue)} / trajet · entretien ${fmtMoney(F.upkeep)} / jour · équipage : ${Object.entries(F.crew).map(([r, n]) => n + ' × ' + ROLES[r].name).join(', ')}</p></div>
        <div class="meta">Prix<br><b>${fmtMoney(F.price)}</b><br><button class="btn primary" data-buy="${k}" ${lock || p.money < F.price ? 'disabled' : ''}>Acheter</button></div></div>`; }).join('');
      const own = p.owned || [];
      const perso = Object.entries(PERSONAL).map(([k, P]) => { const has = own.includes(k); return `<div class="contract"><div class="id" style="font-size:28px">${P.icon}</div><div class="info"><b>${esc(P.name)}</b>
        ${has ? '<span class="tag blue">À vous · parking du siège</span>' : ''}<p>${esc(P.desc)}</p></div>
        <div class="meta">${has ? `<button class="btn" data-psell="${k}">Revendre ${fmtMoney(P.price * 0.6)}</button>` : `Prix<br><b>${fmtMoney(P.price)}</b><br><button class="btn primary" data-pbuy="${k}" ${p.money < P.price ? 'disabled' : ''}>Acheter</button>`}</div></div>`; }).join('');
      body.innerHTML = `<h3>Mes véhicules (vous conduisez)</h3>${perso}
        <p class="muted">Garés au parking du siège à côté du fourgon : F pour monter, puis utilisez-les pour les contrats.</p>
        <h3>Mes moyens de transport (automatiques)</h3><table class="list"><tr><th>Moyen</th><th>État</th><th>Bilan</th><th></th></tr>${owned || '<tr><td colspan="4" class="muted">Aucun pour l’instant : seulement votre fourgon et sa remorque.</td></tr>'}</table>
        <p class="muted">Un moyen de transport ne roule que si son équipage est au complet (onglet Employés). Il enchaîne alors les livraisons tout seul pendant que vous jouez.</p>
        <h3>Acheter</h3>${shop}`;
      body.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const e = buy(this.game.company, b.dataset.buy); if (e) this.game.hud.notify('Achat impossible', e, 'bad'); this.game.audio.cash?.(); this.tablet('fleet'); this.game.save(); });
      body.querySelectorAll('[data-pbuy]').forEach(b => b.onclick = async () => { const e = buyPersonal(this.game.company, b.dataset.pbuy); if (e) return this.game.hud.notify('Achat impossible', e, 'bad'); this.game.audio.cash?.(); await this.game.spawnOwned(); this.game.hud.notify('Nouveau véhicule', `${PERSONAL[b.dataset.pbuy].name} garé au parking du siège.`); this.tablet('fleet'); this.game.save(); });
      body.querySelectorAll('[data-psell]').forEach(b => b.onclick = () => { if (!confirm('Revendre ce véhicule à 60 % de son prix ?')) return; const id = b.dataset.psell; if (this.game.removeOwned(id) === false) return this.game.hud.notify('Impossible', 'Videz-le et sortez-en d’abord.', 'bad'); sellPersonal(this.game.company, id); this.tablet('fleet'); this.game.save(); });
      body.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { if (!confirm('Revendre ce moyen de transport à 60 % de son prix ?')) return; sell(this.game.company, +b.dataset.sell); this.tablet('fleet'); this.game.save(); });
    } else if (tab === 'staff') {
      const total = p.employees.reduce((a, e) => a + e.salary, 0);
      body.innerHTML = `<table class="list"><tr><th>Nom</th><th>Poste</th><th>Salaire / jour</th><th></th></tr>
        ${p.employees.map((e, i) => `<tr><td>${esc(e.name)}</td><td>${esc(e.roleName || e.role)}</td><td>${fmtMoney(e.salary)}</td><td><button class="btn" data-fire="${i}">Licencier</button></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Aucun employé : vous faites vous-même vos livraisons.</td></tr>'}</table>
        <p class="muted">Masse salariale : ${fmtMoney(total)} / jour de jeu (prélevée chaque jour).</p>
        <h3>Recruter</h3><table class="list"><tr><th>Poste</th><th>Salaire / jour</th><th>Frais de recrutement</th><th></th></tr>
        ${Object.entries(ROLES).map(([k, R]) => `<tr><td>${esc(R.name)}</td><td>${fmtMoney(R.salary)}</td><td>${fmtMoney(R.hire)}</td><td><button class="btn primary" data-hire="${k}" ${p.money < R.hire ? 'disabled' : ''}>Embaucher</button></td></tr>`).join('')}</table>`;
      body.querySelectorAll('[data-hire]').forEach(b => b.onclick = () => { const e = hire(this.game.company, b.dataset.hire); if (e) this.game.hud.notify('Recrutement impossible', e, 'bad'); this.tablet('staff'); this.game.save(); });
      body.querySelectorAll('[data-fire]').forEach(b => b.onclick = () => { if (!confirm('Licencier cet employé ?')) return; fire(this.game.company, +b.dataset.fire); this.tablet('staff'); this.game.save(); });
    } else if (tab === 'map') {
      body.innerHTML = `<div class="mapwrap"><canvas id="bigMap" width="980" height="540"></canvas></div>`;
      const g = document.getElementById('bigMap').getContext('2d'), me = this.game.focusPos(), t = this.game.missions.target();
      const plane = this.game.plane.group;
      drawMap(g, { w: 980, h: 540, cx: 20, cz: -60, scale: 0.42, labels: true, plane: { x: plane.position.x, z: plane.position.z, yaw: plane.rotation.y }, route: this.game.hud.route,
        player: { x: me.x, z: me.z, yaw: this.game.current ? this.game.current.yaw() : this.game.rig.yaw + Math.PI },
        markers: [{ x: L.kiosk.x, z: L.kiosk.z, color: '#2f86ff', label: 'Siège NewGen' }, { x: L.villa.x, z: L.villa.z, color: '#3ddc97', label: 'Villa Azur' }, { x: L.dealer.x, z: L.dealer.z, color: '#8d97a5', label: 'Prestige Motors' }, { x: SITES.pins.cam.x, z: SITES.pins.cam.z, color: '#8d97a5', label: 'Résidence des Pins' }, { x: SITES.airport.car.x, z: SITES.airport.car.z, color: '#2f86ff', label: 'Arrivées VIP' }, ...(t ? [{ x: t.x, z: t.z, color: '#ff7a1a', r: 9, label: 'Objectif' }] : [])] });
    }
  }

  // ---------- Pause ----------
  pause() {
    this.show(`<div class="panel pause"><div class="ttl">PAUSE</div><p class="muted">${esc(this.game.profile.company)} · emplacement ${this.game.slot + 1}</p>
      <button class="btn primary" id="pResume">Reprendre</button>
      <button class="btn" id="pTablet">Tablette entreprise</button>
      <button class="btn" id="pSave">Sauvegarder</button>
      <button class="btn" id="pSettings">Paramètres</button>
      <button class="btn" id="pMenu">Menu principal</button></div>`, 'pause');
    document.getElementById('pResume').onclick = () => this.close();
    document.getElementById('pTablet').onclick = () => this.tablet();
    document.getElementById('pSave').onclick = () => { this.game.save(); this.game.hud.notify('Sauvegarde', 'Partie enregistrée dans l’emplacement ' + (this.game.slot + 1) + '.'); };
    document.getElementById('pSettings').onclick = () => this.settings(() => this.pause());
    document.getElementById('pMenu').onclick = () => { this.game.save(); this.close(); this.game.toMenu(); };
  }

  // ---------- Paramètres (partagés menu / pause) ----------
  settingsHTML(s) {
    const sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const rng = (id, v, min = 0, max = 1, step = 0.05) => `<input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}">`;
    return `<h2>Paramètres</h2>
      <div class="set"><span>Qualité graphique</span>${sel('sQ', [['basse', 'Basse'], ['moyenne', 'Moyenne'], ['haute', 'Haute']], s.quality)}</div>
      <div class="set"><span>Météo</span>${sel('sW', [['auto', 'Dynamique'], ['clair', 'Toujours dégagé'], ['pluie', 'Pluie']], s.weather)}</div>
      <div class="set"><span>Cycle jour / nuit</span>${sel('sD', [['1', 'Activé'], ['0', 'Heure figée']], s.dayCycle ? '1' : '0')}</div>
      <div class="set"><span>Volume général</span>${rng('sM', s.master)}</div>
      <div class="set"><span>Musique</span>${rng('sMu', s.music)}</div>
      <div class="set"><span>Effets</span>${rng('sS', s.sfx)}</div>
      <div class="set"><span>Annonces vocales de l'aéroport</span>${sel('sV', [['1', 'Activées'], ['0', 'Désactivées']], s.voice ? '1' : '0')}</div>
      <div class="set"><span>Sensibilité souris</span>${rng('sSe', s.sens, 0.3, 2.5, 0.1)}</div>
      <div class="set"><span>Passer l'introduction au démarrage</span>${sel('sI', [['0', 'Non'], ['1', 'Oui']], s.skipIntro ? '1' : '0')}</div>`;
  }
  bindSettings(root) {
    const g = this.game, s = g.settings, q = id => root.querySelector('#' + id);
    const apply = () => {
      s.quality = q('sQ').value; s.weather = q('sW').value; s.dayCycle = q('sD').value === '1'; s.master = +q('sM').value; s.music = +q('sMu').value; s.sfx = +q('sS').value;
      s.voice = q('sV').value === '1'; s.sens = +q('sSe').value; s.skipIntro = q('sI').value === '1';
      g.applySettings();
    };
    root.querySelectorAll('select,input').forEach(el => el.addEventListener('input', apply));
  }
  settings(back) {
    this.show(`<div class="panel pause" style="width:520px">${this.settingsHTML(this.game.settings)}<div class="row" style="margin-top:20px"><button class="btn primary" id="sBack">Retour</button></div></div>`, 'settings');
    this.bindSettings(ov());
    document.getElementById('sBack').onclick = () => back ? back() : this.close();
  }

  // ---------- Dialogue (lignes successives) ----------
  dialog(who, lines) {
    return new Promise(res => {
      let i = 0;
      const box = document.createElement('div'); box.className = 'panel dialog'; document.body.appendChild(box);
      const render = () => { box.innerHTML = `<div class="who">${esc(who)}</div><div class="txt">${esc(lines[i])}</div><div class="nx">E / CLIC · CONTINUER</div>`; };
      const next = () => { this.game.audio.click(); i++; if (i >= lines.length) { cleanup(); res(); } else render(); };
      const key = e => { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') next(); };
      const cleanup = () => { box.remove(); removeEventListener('keydown', key); };
      box.addEventListener('click', next); addEventListener('keydown', key);
      render(); this.open = 'dialog';
    }).then(() => { this.open = null; });
  }

  // ---------- Fiche d'inspection ----------
  inspection(title, items, confirmLabel) {
    return new Promise(res => {
      this.show(`<div class="panel result"><h2>${esc(title)}</h2><ul class="checklist">${items.map(([k, v, ok]) => `<li><span>${esc(k)}</span><b class="${ok === false ? 'ko' : 'ok'}">${esc(v)}</b></li>`).join('')}</ul>
        <div class="row" style="margin-top:22px;justify-content:flex-end"><button class="btn primary" id="iOk" disabled>${esc(confirmLabel)}</button></div></div>`, 'inspection');
      const lis = ov().querySelectorAll('li');
      lis.forEach((li, i) => setTimeout(() => { li.classList.add('in'); this.game.audio.beep(); if (i === lis.length - 1) { const b = document.getElementById('iOk'); if (b) b.disabled = false; } }, 350 + i * 380));
      document.getElementById('iOk').onclick = () => { this.close(); res(); };
    });
  }

  // ---------- Résultats de mission ----------
  results(r) {
    return new Promise(res => {
      const crit = r.criteria.map(([n, v, note]) => `<div class="crit"><span>${esc(n)}<br><small class="muted">${esc(note)}</small></span><div class="g"><i style="width:${v / 5 * 100}%"></i></div><b>${v.toFixed(1)}</b></div>`).join('');
      const st = Math.round(r.score * 2) / 2;
      this.show(`<div class="panel result"><h2>Contrat ${esc(r.id)} terminé</h2>
        <div style="font:600 20px var(--disp);letter-spacing:.06em">${esc(r.client)} · ${esc(r.vehicle)}</div>
        <div class="stars">${[1, 2, 3, 4, 5].map(i => st >= i ? '★' : st >= i - 0.5 ? '⯪' : `<span class="off">★</span>`).join('')}</div>
        <div class="muted" style="margin:-8px 0 14px">« ${esc(r.comment)} »</div>
        ${crit}
        <div class="reward"><span class="muted">Paiement du client${r.bonus ? ' (bonus excellence inclus)' : ''}<br>Carburant : −${fmtMoney(r.fuelCost).replace('−', '')} · Réputation ${r.repDelta >= 0 ? '+' : ''}${r.repDelta.toFixed(2)}</span><b>${fmtMoney(r.reward)}</b></div>
        <div class="row" style="margin-top:22px;justify-content:flex-end"><button class="btn primary" id="rOk">Continuer</button></div></div>`, 'results');
      document.getElementById('rOk').onclick = () => { this.close(); res(); };
    });
  }
}
