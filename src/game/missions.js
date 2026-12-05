// Gestion des contrats + script complet du contrat M001 (récupération → aéroport → inspection → soute → arrimage → départ)
import * as THREE from 'three';
import { L, SITES } from '../world/layout.js';
import { PLANE_DIMS } from '../world/cargoPlane.js';
import { MISSIONS, CLIENTS, PAINTS, isUnlocked } from './missionsData.js';
import { V } from './cinematics.js';
import { fmtMoney, fmtTime } from '../ui/hud.js';

const ABORT = Symbol('abort');
const clamp = (v, a = 0, b = 5) => Math.max(a, Math.min(b, v));
const pick = a => a[(Math.random() * a.length) | 0];

export class MissionManager {
  constructor(game) { this.game = game; this.active = null; this.waits = []; this.targetFn = null; }
  target() { return this.targetFn ? this.targetFn() : null; }
  idle() {
    this.active = null; this.targetFn = () => V(L.kiosk.x, 0, L.kiosk.z);
    this.game.hud.setObjective('Consultez les contrats disponibles', 'Borne du siège NewGen ou tablette (Tab)'); this.game.hud.setTimer(null);
  }
  accept(id) {
    const idx = MISSIONS.findIndex(m => m.id === id), data = MISSIONS[idx];
    if (!data || this.active) return;
    if (!isUnlocked(this.game.profile, idx)) return this.game.hud.notify('Contrat verrouillé', `Réussissez d’abord ${MISSIONS[idx - 1].id}.`, 'bad');
    this.active = new Mission001(this.game, data, this);
    this.game.hud.notify('Contrat accepté', `${data.id} · ${data.title}`);
    this.active.run();
  }
  abandon() {
    if (!this.active) return;
    this.active.abort(); this.game.company.rate(2.0);
    this.game.hud.notify('Contrat abandonné', 'Le client est mécontent : réputation en baisse.', 'bad');
    this.game.resetMissionWorld(); this.idle(); this.game.save();
  }
  update(dt) {
    for (const w of [...this.waits]) if (w.cond()) { this.waits.splice(this.waits.indexOf(w), 1); w.res(); }
    this.active?.update(dt);
  }
}

class Mission001 {
  constructor(game, data, mgr) {
    this.game = game; this.data = data; this.mgr = mgr; this.id = data.id; this.aborted = false;
    this.client = pick(CLIENTS); this.paint = pick(PAINTS); this.carId = pick(data.cars || ['ferrari_458']); this.site = SITES[data.site] || SITES.villa;
    this.destSite = SITES[data.dest] || pick(Object.values(SITES).filter(x => x !== this.site)); this.dest = this.destSite.name;
    this.timeT = null; this.apronSpeeding = 0; this.speedCool = 0; this.noLights = 0; this.rampImpact = 0;
  }
  abort() { this.aborted = true; for (const w of this.mgr.waits) w.rej(ABORT); this.mgr.waits = []; this.game.clearInteractions(); }
  until(cond) { return new Promise((res, rej) => { if (this.aborted) return rej(ABORT); this.mgr.waits.push({ cond, res, rej }); }); }
  interact(posFn, label, radius = 2.5, blocked = () => null) {
    return new Promise((res, rej) => {
      if (this.aborted) return rej(ABORT);
      const it = this.game.addInteraction({ pos: typeof posFn === 'function' ? posFn : () => posFn, label, radius, blocked, onUse: () => { this.game.removeInteraction(it); res(); } });
      this.mgr.waits.push({ cond: () => false, res: () => { }, rej: e => { this.game.removeInteraction(it); rej(e); } });
    });
  }
  obj(text, sub, target) { this.game.hud.setObjective(text, sub); this.mgr.targetFn = target ? (typeof target === 'function' ? target : () => target) : null; }
  elapsed() { return this.timeT == null ? 0 : (performance.now() - this.timeT) / 1000; }

  update(dt) {
    const g = this.game, car = this.car;
    if (this.timeT != null && !this.delivered) g.hud.setTimer(this.elapsed(), this.data.timeLimit);
    const drv = g.current;
    if (car && drv && (drv === car || drv === g.van)) {
      // professionnalisme : vitesse excessive sur l'aire de trafic, conduite de nuit sans phares
      const p = drv.position, onApron = p.x > L.apron.x0 && p.x < L.apron.x1 && p.z > L.apron.z0 && p.z < -20;
      this.speedCool -= dt;
      if (onApron && drv.kmh > 45 && this.speedCool <= 0) { this.apronSpeeding++; this.speedCool = 6; g.hud.notify('Sécurité aéroport', 'Vitesse limitée à 40 km/h dans la zone cargo.', 'bad'); }
      if (g.env.night > 0.6 && !drv.lights && drv.kmh > 10) this.noLights += dt;
    }
  }

  async run() {
    const g = this.game, ms = this.data;
    try {
      const site = this.site;
      if (ms.night && g.env.night < 0.6) { g.env.time = 22.5; g.hud.notify('Convoi de nuit', 'Il fait nuit : allumez vos phares (L).'); }
      const car = this.car = await g.spawnMissionCar(this.paint.color, site.car, this.carId);
      car.keysGiven = false;
      g.client.show(this.client, site.client);
      const clientPos = V(site.client.x, 0, site.client.z);
      // 1. aller chez le client
      this.obj(`Rendez-vous : ${site.name}`, 'Votre fourgon de service : F pour monter · G pour l’appeler', V(site.gps.x, 0, site.gps.z));
      await this.until(() => g.focusPos().distanceTo(clientPos) < 40);
      if (g.current) g.parkAt(site.park); // le véhicule s'arrête et se gare sur le côté
      await g.cine.play(this.shotsVilla(car, clientPos));
      // 2. parler au client
      this.obj('Parlez au client', `${this.client.name} vous attend sur place (${site.name})`, clientPos);
      await this.interact(() => clientPos, `Parler à ${this.client.name}`, 2.8);
      g.client.lookAt(g.player.pos);
      await g.panels.dialog(`${this.client.name} · ${this.client.title}`, [
        `Bonjour. Vous êtes de ${g.profile.company} ? Parfait.`,
        `Voici ma ${car.name}, coloris ${this.paint.name}. ${this.client.voice}`,
        `Elle doit être livrée à ${this.dest}. Faites l'inspection, je vous remets les clés, et vous la chargez sur votre remorque.`,
      ]);
      // 3. inspection de départ
      this.obj('Inspectez le véhicule avant la prise en charge', 'Approchez-vous de la voiture', () => car.position);
      await this.interact(() => car.position, `Inspecter la ${car.name}`, 3.6);
      this.startDamage = car.damage;
      await g.panels.inspection(`Inspection de départ — ${car.name}`, [
        ['Carrosserie et peinture', 'Aucun défaut', true], ['Jantes et pneumatiques', 'Conformes', true], ['Vitrages et optiques', 'Intacts', true],
        ['Intérieur', 'Impeccable', true], ['Carburant', Math.round(car.fuel / car.def.fuel * 100) + ' %', true], ['Photos de constat', '12 clichés horodatés', true],
      ], 'Valider la prise en charge');
      car.keysGiven = true; g.client.agree(); g.audio.confirm();
      g.hud.notify('Clés remises', `${this.client.name} vous confie la ${car.name}. Le chrono démarre.`);
      this.timeT = performance.now();
      car.stats = { harsh: 0, impacts: 0, maxKmh: 0, dist: 0 };
      // 4. charger : remorque (rampes + sangles, en roulant) ou dépanneuse perso (treuil)
      const dest = this.destSite;
      this.timeT = performance.now(); car.stats = { harsh: 0, impacts: 0, maxKmh: 0, dist: 0 };
      const held = () => g.carriers().find(c => c.cargo === car);
      const nearestC = () => g.carriers().reduce((a, c) => !a || c.host.curPos.distanceTo(car.position) < a.host.curPos.distanceTo(car.position) ? c : a, null);
      const drvOf = c => c.host.van || c.host; // qui conduit le porteur : le fourgon pour la remorque
      const nameOf = c => c.rampCols.length ? 'la remorque' : 'la dépanneuse';
      await this.until(() => {
        if (held()) return true;
        const c = g.carriers().find(k => k.onDeck(car)) || nearestC(), rear = () => c.rearWorld(), side = () => c.worldPoint(1.7, 0, c.o.spotZ);
        if (!c.rampCols.length) { // dépanneuse : treuil
          if (c.anim) this.obj('Chargement au treuil…', 'Le plateau bascule, la voiture monte', side);
          else if (c.canLoad(car) && !g.current) this.obj('Chargez la voiture au treuil', 'Arrière de la dépanneuse · E', rear);
          else if (g.current === car) this.obj('Placez la voiture derrière la dépanneuse', 'Dans l’axe, puis sortez (F)', rear);
          else this.obj('Montez dans la ' + car.name, 'Amenez-la derrière la dépanneuse (F)', () => car.position);
        } else if (c.onDeck(car)) {
          if (g.current === car) this.obj('Arrêtez-vous et sortez', 'Voiture sur le plateau · frein à main · F pour sortir', side);
          else this.obj('Sanglez la voiture', 'Sur le côté de la remorque · E', side);
        } else if (!c.rampsDown) this.obj('Baissez les rampes de la remorque', g.current ? 'Garez-vous, sortez (F), puis E à l’arrière de la remorque' : 'Arrière de la remorque · E', rear);
        else if (g.current === car) this.obj('Montez la voiture sur la remorque', 'Dans l’axe des rampes, au pas · arrêtez-vous contre la butée', side);
        else this.obj('Montez dans la ' + car.name, 'Placez-la dans l’axe derrière les rampes (F)', () => car.position);
        return false;
      });
      const C = held(), D = drvOf(C);
      g.hud.notify('Voiture chargée', `${car.name} bloquée sur ${nameOf(C)}.${C.rampCols.length ? ' Relevez les rampes, puis' : ''} direction : ${dest.name}.`);
      // 5. trajet vers B
      const destPos = V(dest.car.x, 0, dest.car.z);
      await this.until(() => {
        const near = C.host.curPos.distanceTo(destPos) < 14;
        if (g.current === D) this.obj(near ? 'Arrêtez-vous et sortez' : `Livrez la voiture : ${dest.name}`, near ? 'À l’arrêt · F pour sortir' : 'Attention au poids en freinage', near ? destPos : V(dest.gps.x, 0, dest.gps.z));
        else this.obj(`Remontez dans : ${D.name}`, 'F pour monter à bord', () => D.position);
        return near && !g.current && D.kmh < 1;
      });
      this.delivered = true; this.deliverTime = this.elapsed(); g.hud.setTimer(null);
      // 6. décharger
      await this.until(() => {
        const rear = () => C.rearWorld(), side = () => C.worldPoint(1.7, 0, C.o.spotZ);
        const off = C.cargo !== car && !C.anim && !C.onDeck(car) && !C.onRamps(car) && car.position.y < car.bodyY + 0.3;
        if (off) return true;
        if (!C.rampCols.length) this.obj(C.anim ? 'Déchargement au treuil…' : 'Déchargez au treuil', 'Arrière de la dépanneuse · E', rear);
        else if (!C.rampsDown) this.obj('Baissez les rampes', 'Arrière de la remorque · E', rear);
        else if (C.cargo === car) this.obj('Retirez les sangles', 'Sur le côté de la remorque · E', side);
        else if (g.current === car) this.obj('Descendez la voiture en marche arrière', 'Doucement, dans l’axe des rampes', rear);
        else this.obj('Montez dans la ' + car.name, 'Puis reculez pour descendre de la remorque (F)', () => car.position);
        return false;
      });
      g.hud.notify('Voiture déchargée', 'Garez-la puis remettez les clés au destinataire.');
      // 7. remise au destinataire
      const rcpt = { ...pick(CLIENTS.filter(c => c !== this.client)) };
      g.client.show(rcpt, dest.client);
      const rp = V(dest.client.x, 0, dest.client.z);
      this.obj(`Remettez les clés à ${rcpt.name}`, `Destinataire · ${dest.name}`, rp);
      await this.interact(() => rp, `Remettre la ${car.name} à ${rcpt.name}`, 2.8);
      g.client.lookAt?.(g.player.pos);
      const dmg2 = car.damage - this.startDamage;
      await g.panels.inspection(`Livraison — ${dest.name}`, [
        ['Destinataire', rcpt.name, true], ['Carrosserie', dmg2 < 0.5 ? 'Aucun dommage' : `Dommages ${dmg2.toFixed(1)} %`, dmg2 < 0.5],
        ['Temps de livraison', fmtTime(this.deliverTime) + ' / ' + fmtTime(ms.timeLimit), this.deliverTime <= ms.timeLimit],
        ['Chocs enregistrés', String(car.stats.impacts), car.stats.impacts === 0],
        ['Procès-verbal', 'Signé par le destinataire', true],
      ], 'Remettre les clés');
      g.client.agree?.(); g.audio.confirm();
      this.finish();
    } catch (e) { if (e !== ABORT) console.error(e); }
  }

  finish() {
    const g = this.game, car = this.car, ms = this.data, p = g.profile;
    const dmg = car.damage - this.startDamage;
    const cond = clamp(5 * (1 - dmg / 35));
    const ratio = this.deliverTime / ms.timeLimit;
    const time = ratio <= 0.7 ? 5 : ratio <= 1 ? 5 - 2 * (ratio - 0.7) / 0.3 : clamp(3 - (ratio - 1) * 6);
    const quality = clamp(5 - car.stats.harsh * 0.35 - car.stats.impacts * 0.6 - Math.max(0, car.stats.maxKmh - 190) / 30 - this.rampImpact * 1.0);
    const pro = clamp(5 - this.apronSpeeding * 1 - (this.noLights > 8 ? 1 : 0));
    const score = (cond + time + quality + pro) / 4;
    const comments = score >= 4.5 ? 'Service irréprochable. Je ne ferai plus appel à personne d’autre.' : score >= 3.5 ? 'Très bon travail, quelques détails à soigner.' : score >= 2.5 ? 'Correct, sans plus. J’attendais mieux pour ce prix.' : 'Décevant. Je vais réfléchir avant de vous rappeler.';
    const bonus = score >= 4.75 ? 2500 : 0;
    const reward = Math.round(ms.reward * (0.45 + 0.11 * score) / 50) * 50 + bonus;
    const litres = (g.van.def.fuel - g.van.fuel) + (car.def.fuel - car.fuel);
    const fuelCost = Math.round(litres * 1.95);
    g.company.income(reward, `${ms.id} · ${this.client.name} · ${car.name}`);
    g.company.expense(fuelCost, 'Carburant (fourgon + véhicule client)');
    const repDelta = g.company.rate(score);
    // réussite : note ≥ 2,5 et exigences particulières respectées
    const fails = [];
    if (ms.zeroDamage && dmg > 0.5) fails.push(`dommages ${dmg.toFixed(1)} % (zéro dommage exigé)`);
    if (ms.noSpeeding && this.apronSpeeding > 0) fails.push('excès de vitesse en zone cargo');
    if (score < 2.5) fails.push('note inférieure à 2,5 / 5');
    const success = fails.length === 0;
    const idx = MISSIONS.findIndex(m => m.id === ms.id), next = MISSIONS[idx + 1];
    const wasUnlocked = next ? isUnlocked(p, idx + 1) : true;
    const c = p.completed[ms.id] || { count: 0, bestStars: 0, attempts: 0 }; c.attempts = (c.attempts || 0) + 1;
    if (success) { c.count++; c.bestStars = Math.max(c.bestStars, Math.round(score * 2) / 2); }
    p.completed[ms.id] = c;
    const unlockedNow = success && next && !wasUnlocked;
    g.panels.results({
      id: ms.id, client: this.client.name, vehicle: car.name, score, comment: success ? comments : 'Contrat échoué : ' + fails.join(' · ') + '. Recommencez-le pour débloquer la suite.', bonus, reward, fuelCost, repDelta,
      criteria: [
        ['État du véhicule', cond, dmg < 0.5 ? 'Aucun dommage' : `Dommages ${dmg.toFixed(1)} %`],
        ['Respect des délais', time, `${fmtTime(this.deliverTime)} pour ${fmtTime(ms.timeLimit)} autorisées`],
        ['Qualité du transport', quality, `${car.stats.impacts} choc(s) · conduite brusque ${car.stats.harsh.toFixed(1)} s · ${Math.round(car.stats.maxKmh)} km/h max`],
        ['Professionnalisme', pro, `${this.apronSpeeding} excès en zone cargo${this.noLights > 8 ? ' · phares éteints de nuit' : ''}`],
      ],
    }).then(() => {
      g.resetMissionWorld(); this.mgr.idle(); g.save();
      g.hud.notify('Sauvegarde automatique', 'Progression enregistrée.');
      if (unlockedNow) g.hud.notify('Nouveau contrat débloqué', `${next.id} · ${next.title}`, 'money');
      else if (!success) g.hud.notify('Contrat échoué', 'Le contrat suivant reste verrouillé.', 'bad');
      g.hud.notify('Fourgon rapatrié', 'Le service de l’aéroport a ramené votre fourgon au siège.');
    });
  }

  // ---------- Cinématiques ----------
  shotsVilla(car, clientPos) {
    const c = car.position.clone(), vx = this.site.cam.x, vz = this.site.cam.z;
    return [
      { dur: 4.2, from: [V(vx - 90, 38, vz + 55), V(vx + 10, 2, vz)], to: [V(vx - 40, 16, vz + 26), V(vx + 5, 2, vz)], caption: this.site.name.toUpperCase(), sub: 'CLIENT VIP', fov: 50 },
      { dur: 5.2, pos: t => { const a = 0.6 + t * 1.6; return V(c.x + Math.cos(a) * 5.6, 0.75 + t * 0.4, c.z + Math.sin(a) * 5.6); }, look: () => V(c.x, 0.55, c.z), fov: 40, dof: { track: true, aperture: 0.002 }, caption: car.name.toUpperCase(), sub: `${this.paint.name} · valeur déclarée ${fmtMoney(car.def.value)}${car.placeholder ? ' · modèle provisoire' : ''}` },
      { dur: 3.4, from: [V(clientPos.x - 3.2, 1.7, clientPos.z + 2.5), V(clientPos.x, 1.55, clientPos.z)], to: [V(clientPos.x - 2.4, 1.65, clientPos.z + 1.6), V(clientPos.x, 1.6, clientPos.z)], caption: this.client.name.toUpperCase(), sub: this.client.title.toUpperCase(), fov: 35, dof: { track: true, aperture: 0.003 } },
    ];
  }
  shotsPickup(car) {
    const g = this.game;
    const rel = (x, y, z) => () => V(x, y, z).applyQuaternion(car.mesh.quaternion).add(car.mesh.position);
    return [
      { dur: 2.4, from: [rel(1.6, 0.45, 6), rel(0, 0.6, 0)], to: [rel(0.8, 0.4, 4.6), rel(0, 0.6, 0)], fov: 38, caption: 'PRISE EN CHARGE', sub: car.name.toUpperCase(),
        onStart: () => { car.setLights(true); car.revOverride = 0.15; }, onUpdate: k => { car.revOverride = k < 0.45 ? 0.15 : 0.15 + Math.sin((k - 0.45) * 12) * 0.35 + 0.3; } },
      { dur: 2.4, from: [rel(-2.6, 0.5, -4.5), rel(0, 0.7, 0)], to: [rel(-3.4, 1.1, -2.0), rel(0, 0.7, 1)], fov: 45, onUpdate: k => { car.revOverride = 0.2 + (1 - k) * 0.5; },
        onStart: () => setTimeout(() => { car.revOverride = 0; car.setLights(g.env.night > 0.5); }, 2300) },
    ];
  }
  shotsOpen(plane) {
    const P = (x, y, z) => plane.worldPoint(x, y, z);
    return [
      { dur: 3.4, from: [P(16, 3.2, 16), P(0, 6.5, -3)], to: [P(11, 2.4, 20), P(0, 7.5, -2)], fov: 42, caption: 'OUVERTURE DE LA SOUTE', sub: plane.name.toUpperCase() },
      { dur: 3.8, from: [P(-13, 1.3, 32), P(0, 3, 4)], to: [P(-7, 1.6, 27), P(0, 3.5, -4)], fov: 46 },
    ];
  }
  shotsStraps(plane, car) {
    const P = (x, y, z) => plane.worldPoint(x, y, z), g = this.game;
    const cl = plane.toLocal(car.position);
    return [{ dur: 4.4, from: [P(2.4, 6.4, cl.z + 5.5), P(0, 4.6, cl.z)], to: [P(-2.2, 5.6, cl.z + 3.8), P(0, 4.5, cl.z - 0.5)], fov: 55, caption: 'ARRIMAGE', sub: '4 SANGLES À CLIQUET',
      onStart: () => { g.audio.strap(); setTimeout(() => g.audio.strap(), 1100); setTimeout(() => g.audio.strap(), 2200); setTimeout(() => g.audio.strap(), 3200); },
      onUpdate: k => plane.showStraps(car, k) }];
  }
  shotsClose(plane) {
    const P = (x, y, z) => plane.worldPoint(x, y, z);
    return [
      { dur: 3.6, from: [P(-9, 1.4, 30), P(0, 3, 0)], to: [P(-14, 2, 24), P(0, 4.5, -3)], fov: 46, caption: 'FERMETURE DE LA SOUTE', sub: 'VÉHICULE ARRIMÉ' },
      { dur: 3.6, from: [P(18, 4, 10), P(0, 6, -4)], to: [P(24, 7, 2), P(0, 6, -12)], fov: 40 },
    ];
  }
}
