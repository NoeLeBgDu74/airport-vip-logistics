// Chef d'orchestre : chargement du monde, états (menu / jeu / cinématique / pause), boucle, véhicules,
// interactions, sauvegarde, cinématiques globales (arrivée, départ de l'avion).
import * as THREE from 'three';
import { Physics, R as _R } from '../core/physics.js';
import { CATALOG } from '../vehicles/catalog.js';
import { loadHDR, exists } from '../core/assets.js';
import { setAniso } from '../core/textures.js';
import { writeSlot, writeSettings } from '../core/save.js';
import { Environment } from '../world/environment.js';
import { buildAirport } from '../world/airport.js';
import { buildCity } from '../world/city.js';
import { CargoPlane, PLANE_DIMS } from '../world/cargoPlane.js';
import { Ambient } from '../world/ambient.js';
import { L } from '../world/layout.js';
import { Vehicle } from '../vehicles/vehicle.js';
import { Trailer } from '../vehicles/trailer.js';
import { Player, makeCharacter } from '../player/player.js';
import { CameraRig } from '../player/cameraRig.js';
import { Cinematics, V } from './cinematics.js';
import { MissionManager } from './missions.js';
import { Company } from './company.js';
import { PAINTS } from './missionsData.js';
import { HUD } from '../ui/hud.js';
import { Panels } from '../ui/panels.js';
import { Menu } from '../ui/menu.js';

// Aides de commandes : [touches clavier, boutons manette, action]
const KEYS_FOOT = [[['Z', 'Q', 'S', 'D'], ['Stick G'], 'Se déplacer'], [['Maj'], ['L3'], 'Courir'], [['E'], ['A'], 'Interagir'], [['F'], ['B'], 'Véhicule'], [['G'], ['Y'], 'Appeler le fourgon'], [['V'], ['RB'], 'Vue'], [['Tab'], ['View ⧉'], 'Tablette'], [['H'], ['▼'], 'Aide']];
const KEYS_CAR = [[['Z'], ['RT'], 'Accélérer'], [['S'], ['LT'], 'Freiner / arrière'], [['Q', 'D'], ['Stick G'], 'Diriger'], [['Espace'], ['X'], 'Frein à main'], [['L'], ['LB'], 'Phares'], [['V'], ['RB'], 'Vue'], [['F'], ['B'], 'Sortir'], [['H'], ['▼'], 'Aide']];

class ClientNPC {
  constructor(game) { this.game = game; }
  async init() {
    const c = await makeCharacter({ body: 0xe9e3d6, joints: 0xc9a25a });
    Object.assign(this, c); this.root.visible = false; this.game.scene.add(this.root);
    this.actions.idle.play(); this.cur = this.actions.idle;
  }
  show(info, pos = L.client) { this.info = info; this.root.position.set(pos.x, 0, pos.z); this.root.rotation.y = -Math.PI / 2 - 0.5; this.root.visible = true; }
  hide() { this.root.visible = false; }
  lookAt(p) { this.root.rotation.y = Math.atan2(p.x - this.root.position.x, p.z - this.root.position.z); }
  agree() {
    const a = this.actions.agree; if (!a) return;
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; a.play(); this.actions.idle.crossFadeTo(a, 0.3, false);
    setTimeout(() => { this.actions.idle.reset().play(); a.crossFadeTo(this.actions.idle, 0.4, false); }, 2200);
  }
  update(dt) { if (this.root.visible) this.mixer.update(dt); }
}

export class Game {
  constructor(engine, audio, input, settings) {
    this.engine = engine; this.audio = audio; this.input = input; this.settings = settings;
    this.scene = engine.scene; this.state = 'boot'; this.time = 0; this.acc = 0;
    this.interactions = []; this.current = null; this.missionCar = null; this.profile = null;
    this.hud = new HUD(this); this.panels = new Panels(this); this.menu = new Menu(this);
    this.input.onDevice = (d, connected) => this.hud.deviceChanged(d, connected);
    this.cine = new Cinematics(this);
    this.panels.onPanelClosed = () => { if (this.state === 'play' && !this.cine.playing) this.input.lock(); };
  }

  // ---------- Chargement ----------
  async load(progress) {
    const step = (k, label) => progress?.(k, label);
    step(0.05, 'Initialisation de la physique');
    this.phys = new Physics();
    setAniso(this.engine.renderer);
    step(0.12, 'Ciel et éclairage');
    const hdr = await loadHDR('assets/env/venice_sunset_1k.hdr');
    const pm = new THREE.PMREMGenerator(this.engine.renderer); const envMap = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose();
    this.env = new Environment(this.engine, envMap);
    step(0.25, 'Construction de la ville');
    const ctx = { scene: this.scene, phys: this.phys, env: this.env };
    buildAirport(ctx);
    step(0.4, 'Routes, quartier d’affaires et villas');
    buildCity(ctx); this.worldCtx = ctx;
    step(0.5, 'Avions cargo');
    this.plane = new CargoPlane(ctx, { x: L.stand.x, z: L.stand.z, yaw: 0, livery: 'newgen' });
    this.plane2 = new CargoPlane(ctx, { x: L.stand2.x, z: L.stand2.z, yaw: 0, livery: 'other', lite: true, name: 'Aérofret 777F' });
    { const s = L.stand2, P = this.phys; P.box(s.x, 4.2, s.z - 32, 3.3, 1.9, 24); for (const sx of [-1, 1]) for (const sp of [10.5, 19.5]) P.box(s.x + sx * (2.4 + sp), 2.15, s.z - 20 - sp * 0.71 + 2.6, 1.45, 1.45, 3.6); for (const gx of [-4.8, -1.7, 1.7, 4.8]) P.box(s.x + gx, 1.3, s.z - 28.4, 0.75, 1.3, 1.6); P.box(s.x, 4, s.z - 5, 3, 3, 5); }
    step(0.6, 'Véhicules');
    // fourgon de service : vrai modèle (Mercedes Sprinter) ; repli sur le modèle procédural si le fichier manque
    this.van = await Vehicle.create(this, 'van_sprinter', { x: L.van.x, z: L.van.z, yaw: L.van.yaw }).catch(e => { console.warn('[AVL] Sprinter indisponible', e); return Vehicle.create(this, 'van_newgen', { x: L.van.x, z: L.van.z, yaw: L.van.yaw }); });
    this.trailer = new Trailer(this, this.van); this.van.trailer = this.trailer; // remorque porte-voiture attelée
    this.displayCars = [];
    for (const [i, [x, z]] of ctx.storageSlots.entries()) this.displayCars.push(await Vehicle.create(this, 'ferrari_458', { static: true, x, z, yaw: Math.PI, paint: PAINTS[(i + 1) % PAINTS.length].color }));
    for (const [i, [x, z, yaw]] of ctx.showroomSlots.entries()) this.displayCars.push(await Vehicle.create(this, 'ferrari_458', { static: true, x, z, yaw, paint: [0xc8102e, 0xf0f0f0, 0x101215, 0x1f4fb8][i] }));
    step(0.78, 'Personnages');
    this.player = await Player.create(this); this.player.setActive(false);
    this.client = new ClientNPC(this); await this.client.init();
    step(0.88, 'Circulation et passants');
    this.ambient = new Ambient(this); await this.ambient.init();
    this.rig = new CameraRig(this.engine.camera, this.phys);
    this.missions = new MissionManager(this);
    await this.audio.loadSamples();
    this.van.sound = this.audio.createEngine(this.van.def.sound);
    this.applySettings();
    step(0.96, 'Compilation des shaders');
    this.engine.renderer.compile(this.scene, this.engine.camera);
    // si Échap libère la souris pendant le jeu : pause
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.state === 'play' && !this.panels.open && !this.cine.playing) this.panels.pause(); });
    step(1, 'Prêt');
  }

  applySettings() {
    const s = this.settings;
    this.engine.setQuality(s.quality, this.env?.sun);
    this.audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx }); this.audio.voice = s.voice;
    this.input.sens = s.sens;
    if (this.env) { this.env.setWeather(s.weather); this.env.cycle = s.dayCycle; }
    writeSettings(s);
  }

  // ---------- Menu ----------
  toMenu() {
    if (this.missions.active) { this.missions.active.abort(); this.resetMissionWorld(); }
    if (this.current) this.exitVehicle(true);
    this.state = 'menu'; this.hud.show(false); this.panels.close(); this.input.wantLock = false; this.input.unlock();
    this.player.setActive(false); this.menuT = 0; this.rig.active = false;
    this.audio.startMusic('menu'); this.audio.ambienceLevel(0.35);
    this.menu.show();
  }

  // ---------- Nouvelle partie / chargement ----------
  async startGame(profile, slot) {
    this.audio.confirm();
    const fade = document.getElementById('fade'); fade.classList.remove('out');
    await new Promise(r => setTimeout(r, 1100));
    this.menu.hide();
    this.profile = profile; this.slot = slot;
    this.company = new Company(profile, { onMoney: (a, label) => this.hud.notify(a >= 0 ? 'Paiement reçu' : 'Dépense', `${label} · ${a >= 0 ? '+' : ''}${Math.round(a).toLocaleString('fr-FR')} €`, a >= 0 ? 'money' : 'bad') });
    this.env.time = profile.timeOfDay ?? 17.2;
    this.player.setActive(true); this.player.setPosition(L.spawn.x, 0.05, L.spawn.z, L.spawn.yaw);
    this.rig.active = true; this.rig.yaw = L.spawn.yaw + Math.PI; this.rig.pitch = -0.15; this.rig.setMode('foot-' + this.rig.footMode, true);
    this.van.teleport(L.van.x, 0, L.van.z, L.van.yaw); this.van.fuel = this.van.def.fuel;
    this.missions.idle();
    this.state = 'play'; this.hud.show(true); this.input.wantLock = true;
    const resumed = profile.flags.introSeen && this.restoreWorld(profile.world);
    for (const v of this.owned || []) v.dispose(); this.owned = []; this.spawnOwned();
    if (!this._saveHooks) { this._saveHooks = true; addEventListener('pagehide', () => this.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); }); }
    this.audio.startMusic('game'); this.audio.startAmbience(); this.audio.ambienceLevel(1);
    this.update(0.016);
    fade.classList.add('out');
    if (!profile.flags.introSeen) {
      await new Promise(r => setTimeout(r, 400));
      await this.playArrival();
      profile.flags.introSeen = true; this.save();
      this.hud.notify('Bienvenue', `${profile.company} démarre avec ${profile.money.toLocaleString('fr-FR')} € et un fourgon de service.`);
    }
    if (resumed) {
      this.hud.notify('Partie reprise', 'Vous reprenez là où vous vous étiez arrêté.');
      const mid = profile.world.mission;
      if (mid) { this.missions.accept(mid); this.hud.notify('Contrat repris', 'Le contrat en cours repart de la prise en charge chez le client.'); }
    } else this.hud.notify('Votre véhicule', 'Le fourgon de service NewGen est juste à côté de vous : F pour monter.');
    this.input.lock();
  }
  save() {
    if (!this.profile || this.state !== 'play') return;
    this.profile.timeOfDay = this.env.time;
    // position dans le monde : on reprend exactement là où on était
    const v = this.current, p = v ? v.position : this.player.pos, van = this.van;
    const a = this.missions.active;
    this.profile.world = {
      x: p.x, y: p.y, z: p.z, yaw: v ? v.yaw() : this.player.facing, camYaw: this.rig.yaw,
      inVan: v === van, inCar: !!v && v !== van,
      van: { x: van.position.x, z: van.position.z, yaw: van.yaw(), fuel: van.fuel },
      mission: a ? (a.data?.id || a.def?.id || null) : null,
    };
    writeSlot(this.slot, this.profile);
  }
  // Restaure la position sauvegardée (appelé au chargement d'une partie)
  restoreWorld(w) {
    const ok = n => Number.isFinite(n) && Math.abs(n) < 5000;
    if (!w || !ok(w.x) || !ok(w.z)) return false;
    const vanW = w.van;
    if (vanW && ok(vanW.x) && ok(vanW.z)) { this.van.teleport(vanW.x, 0, vanW.z, vanW.yaw || 0); if (Number.isFinite(vanW.fuel)) this.van.fuel = Math.max(5, vanW.fuel); }
    // en hauteur (soute de l'avion, rampe) ou dans la voiture du client : on repose le joueur au sol, à côté du fourgon
    const lifted = !ok(w.y) || w.y > 1.2 || w.inCar;
    if (w.inVan) { this.enterVehicle(this.van); }
    else if (lifted) { const d = this.van.doorPoint(); this.player.setPosition(d.x, 0.3, d.z, this.van.yaw()); }
    else this.player.setPosition(w.x, Math.max(0.3, w.y + 0.3), w.z, w.yaw || 0);
    if (Number.isFinite(w.camYaw)) this.rig.yaw = w.camYaw;
    return true;
  }

  // ---------- Interactions (touche E) ----------
  addInteraction(it) { this.interactions.push(it); return it; }
  removeInteraction(it) { const i = this.interactions.indexOf(it); if (i >= 0) this.interactions.splice(i, 1); }
  clearInteractions() { this.interactions.length = 0; }
  focusPos() { return this.current ? this.current.position : this.player.pos; }

  // ---------- Véhicules ----------
  drivables() { return [this.van, ...(this.owned || []), this.missionCar].filter(Boolean); }
  // véhicules personnels achetés : garés au parking du siège, à côté du fourgon
  async spawnOwned() {
    this.owned ??= [];
    const ids = this.profile?.owned || [];
    for (const id of ids) {
      if (this.owned.some(v => v.id === id)) continue;
      const k = this.owned.length + 1, at = { x: L.van.x - 7 * k, z: L.van.z, yaw: L.van.yaw };
      const v = await Vehicle.create(this, id, at).catch(e => { console.warn('[AVL] véhicule perso indisponible', id, e); return null; });
      if (!v) continue;
      v.keysGiven = true; v.owned = true; v.sound = v.sound || this.audio.createEngine(v.def.sound);
      this.owned.push(v);
    }
  }
  removeOwned(id) {
    const i = (this.owned || []).findIndex(v => v.id === id); if (i < 0) return true;
    const v = this.owned[i]; if (this.current === v || v.carrier?.cargo) return false;
    v.dispose(); this.owned.splice(i, 1); return true;
  }
  async spawnMissionCar(paint, at = L.villaCar, id = 'ferrari_458') {
    if (this.missionCar) { this.missionCar.dispose(); this.missionCar = null; }
    if (!CATALOG[id]) id = 'ferrari_458';
    const car = await Vehicle.create(this, id, { x: at.x, z: at.z, yaw: at.yaw, paint });
    car.sound = this.audio.createCarEngine(car.def.sound, car.def.soundId || id);
    car.onImpact = (v, mag, dmg) => { this.audio.impact(mag / 3.6); if (this.current === v && dmg > 1) this.hud.notify('Choc', `${v.name} endommagée (−${dmg.toFixed(1)} %)`, 'bad'); };
    this.van.onImpact = (v, mag, dmg) => {
      this.audio.impact(mag / 3.6);
      const c = this.trailer?.cargo; // un choc du fourgon secoue la voiture sanglée sur la remorque
      if (c) { c.stats.impacts++; const d = dmg * 0.6; c.damage = Math.min(100, c.damage + d); if (d > 1) this.hud.notify('Choc', `${c.name} secouée sur la remorque (−${d.toFixed(1)} %)`, 'bad'); }
    };
    this.missionCar = car;
    if (car.placeholder) console.info('[AVL] ' + car.def.placeholderNote);
    return car;
  }
  resetMissionWorld() {
    if (this.current === this.missionCar && this.missionCar) this.exitVehicle(true);
    this.trailer?.clear(); for (const v of this.owned || []) v.carrier?.clear();
    this.missionCar?.dispose(); this.missionCar = null;
    this.client.hide(); this.clearInteractions();
    const p = this.plane; p.anim = null; p.doorT = 0; p.rampT = 0; p.applyDoor(); p.applyRamp(); p.showStraps(null); p.setPose(L.stand.x, 0, L.stand.z, 0); p.gear.visible = true; p.engineSpin = 0; p.panelScreen.emissive.set(0x2f86ff);
    if (this.current !== this.van && this.van.position.distanceTo(V(L.van.x, 0, L.van.z)) > 40) this.van.teleport(L.van.x, 0, L.van.z, L.van.yaw);
    this.van.fuel = this.van.def.fuel;
  }
  // Arrivée chez le client : on stoppe net le véhicule conduit et on le gare hors du portail
  parkAt(p) {
    const v = this.current; if (!v) return;
    v.teleport(p.x, 0, p.z, p.yaw);
    v.input = { throttle: 0, brake: 0, steer: 0, handbrake: true };
  }
  // Appel du fourgon de service : il est amené à côté du joueur, sur un emplacement libre
  callVan() {
    const van = this.van, p = this.player.pos;
    if (this.current) return;
    if (p.y > 1.2) return this.hud.notify('Impossible ici', 'Descendez au niveau du sol pour appeler le fourgon.', 'bad');
    if (van.position.distanceTo(p) < 12) return this.hud.notify('Fourgon déjà là', 'Il est juste à côté de vous : F pour monter.');
    const f = this.player.facing, fw = V(Math.sin(f), 0, Math.cos(f)), rt = V(Math.cos(f), 0, -Math.sin(f));
    const R = _R, w = this.phys.world;
    const shape = new R.Cuboid(1.25, 1.2, 3.2);
    for (const [a, b] of [[4.5, 0], [-4.5, 0], [0, 7], [0, -7], [7, 4], [-7, 4], [9, 0], [-9, 0]]) {
      const c = p.clone().addScaledVector(rt, a).addScaledVector(fw, b);
      const yaw = f, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw);
      let blocked = false;
      w.intersectionsWithShape({ x: c.x, y: 1.45, z: c.z }, q, shape, col => { const body = col.parent(); if (body && body.handle === van.body?.handle) return true; blocked = true; return false; });
      if (blocked) continue;
      van.teleport(c.x, 0, c.z, yaw); van.input = { throttle: 0, brake: 0, steer: 0, handbrake: true };
      this.audio.confirm(); return this.hud.notify('Fourgon appelé', 'Votre fourgon de service est garé à côté de vous.');
    }
    this.hud.notify('Pas de place', 'Aucun emplacement libre ici : avancez dans un endroit dégagé.', 'bad');
  }
  enterVehicle(v) {
    if (v.locked) return this.hud.notify('Véhicule arrimé', 'La voiture est sanglée sur la remorque : déchargez-la d’abord.');
    if (v === this.missionCar && !v.keysGiven) return this.hud.notify('Véhicule verrouillé', 'Le client doit d’abord vous remettre les clés (inspection de départ).', 'bad');
    this.current = v; v.driver = this.player; v.input = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.player.setActive(false); this.audio.door(true);
    if (this.env.night > 0.5) v.setLights(true);
    this.rig.carYawS = v.yaw(); this.rig.orbitYaw = 0; this.rig.setMode('car-' + this.rig.carMode);
  }
  exitVehicle(force = false) {
    const v = this.current; if (!v) return;
    if (!force && v.kmh > 8) return this.hud.notify('Trop rapide', 'Arrêtez le véhicule avant d’en sortir.');
    const dp = v.doorPoint(), gy = Math.max(0, v.position.y - v.bodyY + 0.05);
    v.driver = null; v.input = { throttle: 0, brake: 0, steer: 0, handbrake: true }; this.current = null;
    this.player.setActive(true); this.player.setPosition(dp.x, gy + 0.3, dp.z, v.yaw()); // un peu au-dessus du sol : la capsule ne doit jamais commencer enfoncée dans un plancher (soute)
    this.audio.door(true);
    this.rig.yaw = v.yaw() + Math.PI; this.rig.setMode('foot-' + this.rig.footMode);
  }
  nearestVehicle() {
    let best = null, bd = 1e9; const p = this.player.pos;
    for (const v of this.drivables()) { const d = Math.min(v.doorPoint().distanceTo(p), v.position.clone().setY(p.y).distanceTo(p) - 1.2); if (d < bd) { bd = d; best = v; } }
    return bd < 2.4 ? best : null;
  }

  // ---------- Boucle ----------
  update(dt) {
    dt = Math.min(dt, 0.1); this.time += dt;
    const inp = this.input, st = this.state;
    inp.poll(dt); this.uiNav();
    if (st === 'menu') this.updateMenuCam(dt);
    if (st === 'play') this.handleKeys(dt);
    const uiBlock = this.panels.open && this.panels.open !== 'dialog' ? this.panels.open : (this.panels.open === 'dialog' ? 'dialog' : null);
    const frozen = this.panels.open === 'pause' || this.panels.open === 'settings';
    if (!frozen) {
      // entrées du véhicule conduit
      const v = this.current;
      if (v) {
        const drive = st === 'play' && !uiBlock && !this.cine.playing;
        const d = inp.drive(); // clavier ou gâchettes / stick analogiques
        v.input.throttle = drive ? d.throttle : 0;
        v.input.brake = drive ? d.brake : 0;
        v.input.steer = drive ? d.steer : 0;
        v.input.handbrake = !drive ? true : inp.key('Space');
      } else if (st === 'play' && this.player.collider.isEnabled()) {
        this.player.update(dt, inp, this.rig.yaw, !!uiBlock || this.cine.playing);
      }
      // physique à pas fixe
      this.acc += dt; let n = 0;
      while (this.acc >= this.phys.step && n < 5) {
        for (const veh of this.drivables()) { veh.step(this.phys.step); if (veh === this.van) this.trailer?.step(this.phys.step); }
        this.phys.world.step(); this.acc -= this.phys.step; n++;
      }
      if (n >= 5) this.acc = 0;
      const alpha = this.acc / this.phys.step;
      for (const veh of this.drivables()) veh.render(alpha, dt);
      this.trailer?.render(alpha, dt);
      this.plane.update(dt, this.time); this.plane2.update(dt, this.time);
      this.ambient.update(dt, this.time); this.client.update(dt);
      if (this.profile && st !== 'menu') { this.profile.playtime += dt; this.company.tick(dt * this.env.speed * (this.env.cycle ? 1 : 0)); }
      this.env.update(dt, this.cine.playing ? this.engine.camera.position : this.focusPos());
      if (st === 'play') this.missions.update(dt);
      if (st === 'play' && !this.cine.playing && (this.autoSaveT = (this.autoSaveT ?? 30) - dt) <= 0) { this.autoSaveT = 30; this.save(); } // sauvegarde auto
      // tir de pneus
      const slip = this.current ? this.current.slip : 0; this.audio.tire(slip);
      // manette : légère vibration en glisse et au rupteur
      if (this.current && (this.rumbleT = (this.rumbleT || 0) - dt) <= 0) {
        const c = this.current, red = c.rpm > c.def.redline * 0.96 ? 0.25 : 0;
        if (slip > 0.15 || red) { this.input.rumble(slip * 0.35, Math.max(slip * 0.6, red), 140); this.rumbleT = 0.12; }
      }
    }
    // caméra
    const m = inp.mouse();
    if (this.cine.playing) { if (inp.hit('Space', 'Escape', 'KeyE')) this.cine.skip(); this.cine.update(dt); }
    else if (st === 'play' && !frozen) this.rig.update(dt, uiBlock ? { x: 0, y: 0 } : m, uiBlock ? 0 : inp.wheel, { vehicle: this.current, player: this.current ? null : this.player });
    if (st === 'play') { this.hud.update(dt); this.updatePrompt(); this.hud.keys(this.current ? KEYS_CAR : KEYS_FOOT, inp.usingPad); }
    this.hud.root.style.opacity = this.cine.playing ? '0' : '1';
    this.engine.render();
    inp.endFrame();
  }

  // Navigation des menus à la manette : croix / stick = déplacer la sélection, A = valider, B = retour
  uiNav() {
    const inp = this.input; if (!inp.usingPad) return;
    const ov = document.getElementById('overlay'), menu = document.getElementById('menu');
    const box = ov && !ov.classList.contains('hidden') ? ov : (this.state === 'menu' && menu && !menu.classList.contains('hidden') ? menu : null);
    if (!box) return;
    const items = [...box.querySelectorAll('button:not([disabled]), [data-slot], input, select')].filter(e => e.offsetParent !== null);
    if (!items.length) return;
    let i = items.indexOf(document.activeElement);
    const move = k => { i = i < 0 ? 0 : (i + k + items.length) % items.length; items[i].focus(); items[i].scrollIntoView?.({ block: 'nearest' }); this.audio.click?.(); };
    if (inp.hit('PadDown', 'PadRight', 'NavDown', 'NavRight')) move(1);
    if (inp.hit('PadUp', 'PadLeft', 'NavUp', 'NavLeft')) move(-1);
    if (inp.hit('KeyE')) {
      const el = i >= 0 ? items[i] : (box.querySelector('.btn.primary:not([disabled])') || items[0]);
      if (el && el.tagName !== 'INPUT') el.click();
    }
    if (inp.hit('KeyF')) { // B : retour
      const back = box.querySelector('#tClose, #pResume, [data-back], .back');
      if (back) back.click(); else if (this.panels.open && this.panels.open !== 'dialog') this.panels.close();
    }
  }

  handleKeys() {
    const inp = this.input, p = this.panels;
    if (this.cine.playing) return;
    if (p.open && performance.now() - p.openedAt < 350) return;
    if (inp.hit('Tab')) { if (p.open === 'tablet') { p.close(); this.input.lock(); } else if (!p.open) { this.input.unlock(); p.tablet(); } return; }
    if (inp.hit('Escape')) { if (p.open && p.open !== 'dialog') { p.close(); } else if (!p.open) { this.input.unlock(); p.pause(); } return; }
    if (p.open) return;
    if (inp.hit('KeyH', 'PadDown')) this.hud.toggleHelp(!!this.current, inp.usingPad);
    if (inp.hit('KeyV')) this.rig.toggleView(!!this.current);
    if (inp.hit('KeyG') && !this.current) this.callVan();
    if (inp.hit('KeyF')) { if (this.current) this.exitVehicle(); else { const v = this.nearestVehicle(); if (v) this.enterVehicle(v); } }
    if (this.current) {
      if (inp.hit('KeyL')) { this.current.setLights(!this.current.lights); this.audio.click(); }
      if (inp.hit('KeyR') && this.current.kmh < 5 && !this.current.locked) { const c = this.current; c.teleport(c.position.x, Math.max(0, c.position.y - c.bodyY), c.position.z, c.yaw()); this.hud.notify('Véhicule redressé', ''); }
    } else if (inp.hit('KeyE') && this.activeInteraction) {
      const it = this.activeInteraction; this.activeInteraction = null; this.audio.click(); it.onUse();
    }
  }
  updatePrompt() {
    this.activeInteraction = null;
    if (this.current || this.panels.open || this.cine.playing) { this.hud.prompt(null); return; }
    const p = this.player.pos; let best = null, bd = 1e9, blockedMsg = null;
    for (const it of this.interactions) {
      const d = it.pos().clone().setY(p.y).distanceTo(p);
      if (d > it.radius) continue;
      const b = it.blocked?.(); if (b) { blockedMsg = b; continue; }
      if (d < bd) { bd = d; best = it; }
    }
    if (!best) { const c = this.carrierPrompt(p); if (c?.blocked) blockedMsg = c.blocked; else if (c) best = c; }
    // borne des contrats (hors contrat actif)
    if (!best && !this.missions.active && V(L.kiosk.x, p.y, L.kiosk.z).distanceTo(p) < 2.2) best = { label: 'Consulter les contrats', onUse: () => { this.input.unlock(); this.panels.tablet('contracts'); } };
    if (best) { this.activeInteraction = best; this.hud.prompt(best.label, 'E'); }
    else if (blockedMsg) this.hud.prompt(blockedMsg, '!');
    else { const v = this.nearestVehicle(); this.hud.prompt(v ? `Monter dans : ${v.name}` : null, 'F'); }
  }

  // plateaux porte-voiture (remorque, dépanneuse…) : boutons rampes et sangles, toujours disponibles à pied
  carriers() { return [this.trailer?.carrier, ...this.drivables().map(v => v.carrier)].filter(Boolean); }
  carrierPrompt(p) {
    let best = null, bd = 1e9;
    const offer = (d, r, it) => { if (d < r && d < bd) { bd = d; best = it; } };
    for (const c of this.carriers()) {
      if (c.anim) continue;
      const dist = (x, z) => c.worldPoint(x, 0, z).setY(p.y).distanceTo(p);
      const dRear = Math.min(dist(1.6, c.o.rearZ), dist(-1.6, c.o.rearZ), dist(0, c.o.rearZ - c.o.reach - 0.6));
      const dSide = Math.min(dist(1.7, c.o.spotZ), dist(-1.7, c.o.spotZ));
      if (!c.rampCols.length) { // dépanneuse : plateau basculant + treuil
        const car = this.drivables().find(v => c.canLoad(v));
        if (car) offer(dRear, 2.6, { label: `Charger la ${car.name} au treuil`, onUse: () => { this.audio.strap?.(); c.load(car).then(() => this.hud.notify('Voiture chargée', 'Plateau relevé, voiture sanglée.')); } });
        if (c.cargo) offer(dRear, 2.6, !c.o.stopped() ? { blocked: 'Arrêtez la dépanneuse' } : { label: `Décharger la ${c.cargo.name} au treuil`, onUse: () => { this.audio.strap?.(); c.unload(); } });
        continue;
      }
      if (c.cargo) offer(dSide, 2.6, { label: `Retirer les sangles (${c.cargo.name})`, onUse: () => { c.unstrap(); this.hud.notify('Sangles retirées', c.rampsReady ? 'Descendez la voiture en marche arrière, doucement.' : 'Baissez les rampes pour descendre la voiture.'); } });
      else { const car = this.drivables().find(v => c.canStrap(v)); if (car) offer(dSide, 2.6, { label: `Sangler la ${car.name} (4 sangles)`, onUse: () => { c.strap(car); this.hud.notify('Voiture sanglée', 'Relevez les rampes avant de partir.'); } }); }
      if (c.rampCols.length) {
        if (c.rampsDown) {
          const under = this.drivables().find(v => c.onRamps(v));
          offer(dRear, 2.4, under ? { blocked: 'Voiture sur les rampes : impossible de les relever' } : { label: 'Relever les rampes', onUse: () => c.setRamps(false) });
        } else offer(dRear, 2.4, !c.o.stopped() ? { blocked: 'Arrêtez le fourgon pour baisser les rampes' } : { label: 'Baisser les rampes', onUse: () => { c.setRamps(true); this.hud.notify('Rampes baissées', 'Montez la voiture doucement, dans l’axe, puis sanglez-la.'); } });
      }
    }
    return best;
  }

  updateMenuCam(dt) {
    this.menuT = (this.menuT || 0) + dt;
    const t = this.menuT * 0.035, c = V(L.stand.x, 0, L.stand.z - 28);
    const r = 62 + Math.sin(t * 1.7) * 10;
    const cam = this.engine.camera;
    cam.position.set(c.x + Math.cos(t + 0.6) * r, 9 + Math.sin(t * 1.3) * 4, c.z + Math.sin(t + 0.6) * r + 10);
    cam.lookAt(c.x - 6, 5, c.z + 6); cam.fov = 42; cam.updateProjectionMatrix();
  }

  // ---------- Cinématiques globales ----------
  playArrival() {
    const pp = this.player.pos, tv = this.trailer?.curPos || V(L.van.x, 0, L.van.z - 7);
    return this.cine.play([
      { dur: 5, from: [V(120, 90, 160), V(-40, 0, -40)], to: [V(30, 55, 60), V(-50, 0, -45)], caption: 'VIP CAR LOGISTICS', sub: 'CONVOYAGE DE VOITURES D’EXCEPTION', fov: 45 },
      { dur: 5, pos: t => { const a = 2.4 - t * 1.1; return V(tv.x + Math.cos(a) * 11, 3.2 - t * 1.2, tv.z + 3 + Math.sin(a) * 11); }, look: () => V(tv.x, 1, tv.z + 3), fov: 42, caption: 'VOTRE FOURGON + REMORQUE', sub: 'RAMPES ET SANGLES · UNE VOITURE PAR TRAJET' },
      { dur: 4.5, from: [V(-30, 2.5, -8), V(-75, 7, -40)], to: [V(-44, 5, -18), V(-75, 12, -38)], caption: this.profile.company.toUpperCase(), sub: 'VOTRE ENTREPRISE · SIÈGE SOCIAL', fov: 50, dof: { focus: 30, aperture: 0.0006 } },
      { dur: 3.5, from: [V(pp.x + 6, 3, pp.z + 7), V(pp.x, 1.5, pp.z)], to: [V(pp.x + 2.5, 2.4, pp.z + 4.5), V(pp.x, 1.4, pp.z)], caption: 'PREMIER CONTRAT', sub: 'RENDEZ-VOUS À LA BORNE DES CONTRATS', fov: 45 },
    ]);
  }
  // Départ : repoussage, roulage, décollage — la voiture arrimée suit l'avion
  async departure(dest) {
    const p = this.plane, rz = L.runway.z, tz = L.taxiway.z, jet = this.audio.createJet();
    const f = { v: 0, x: 0, y: 0, pitch: 0 };
    const pose = (x, y, z, yaw, pitch = 0) => { p.setPose(x, y, z, yaw, pitch, true); p.group.updateMatrixWorld(true); };
    const P = (x, y, z) => () => p.worldPoint(x, y, z);
    await this.cine.play([
      { dur: 7, linear: true, pos: () => V(L.stand.x + 26, 2.2, L.stand.z + 30), look: P(0, 5, -18), fov: 40, caption: `VOL NG 7741 · ${dest.toUpperCase()}`, sub: 'REPOUSSAGE',
        onStart: () => { p.engineSpin = 4; jet?.set(0.15, 0.2); }, onUpdate: k => pose(L.stand.x, 0, L.stand.z - 30 * k, 0) },
      { dur: 7, linear: true, pos: P(32, 4.5, -6), look: P(0, 5, -25), fov: 48, caption: 'ROULAGE', sub: 'TAXIWAY ALPHA',
        onStart: () => { p.engineSpin = 18; jet?.set(0.35, 0.4); }, onUpdate: k => pose(280 - 60 * k, 0, tz, -Math.PI / 2) },
      { dur: 13, linear: true, pos: () => V(-430, 1.7, rz + 40), look: P(0, 5, -28), fov: [26, 34], caption: 'DÉCOLLAGE', sub: dest.toUpperCase(),
        onStart: () => { Object.assign(f, { v: 0, x: -900, y: 0, pitch: 0 }); p.engineSpin = 40; jet?.set(1, 1); },
        onUpdate: (k, dt) => { f.v += 4.8 * dt; f.x += f.v * dt; if (f.v > 58) { f.pitch = Math.min(0.17, f.pitch + dt * 0.08); f.y += f.v * Math.sin(f.pitch) * dt; } pose(f.x, f.y, rz, Math.PI / 2, -f.pitch); } },
      { dur: 6, linear: true, pos: () => V(f.x - 140, 4, rz - 30), look: P(0, 4, -25), fov: 38, caption: 'LIVRAISON EN COURS', sub: this.missionCar ? this.missionCar.name.toUpperCase() + ' À BORD' : '',
        onUpdate: (k, dt) => { f.v += 3 * dt; f.x += f.v * dt; f.pitch = Math.min(0.2, f.pitch + dt * 0.03); f.y += f.v * Math.sin(f.pitch) * dt; if (f.y > 15) p.gear.visible = false; pose(f.x, f.y, rz, Math.PI / 2, -f.pitch); jet?.set(Math.max(0.2, 1 - k), 1); } },
    ]);
    jet?.stop();
  }
  // Vol puis atterrissage à destination. Le décor d'arrivée est le même aéroport (pas de 2e carte) :
  // l'avion se pose, roule et s'immobilise au poste de stationnement, nez vers le parking « Arrivées VIP ».
  async arrival(dest) {
    const p = this.plane, rz = L.runway.z, tz = L.taxiway.z, jet = this.audio.createJet();
    const f = { v: 0, x: 0, y: 0, pitch: 0 };
    const pose = (x, y, z, yaw, pitch = 0) => { p.setPose(x, y, z, yaw, pitch, true); p.group.updateMatrixWorld(true); };
    const P = (x, y, z) => () => p.worldPoint(x, y, z);
    const city = dest.replace(/\s*\(.*\)/, '').toUpperCase();
    await this.cine.play([
      { dur: 5, linear: true, pos: P(-60, 18, 90), look: P(0, 4, -20), fov: 40, caption: 'EN VOL', sub: `CROISIÈRE · DESTINATION ${city}`,
        onStart: () => { p.gear.visible = false; p.engineSpin = 40; jet?.set(0.5, 0.8); }, onUpdate: k => pose(-200 + 300 * k, 420, rz + 600, Math.PI / 2, 0) },
      { dur: 10, linear: true, pos: () => V(-260, 3, rz + 55), look: P(0, 4, -20), fov: [30, 42], caption: 'ATTERRISSAGE', sub: city,
        onStart: () => { Object.assign(f, { v: 75, x: -1250, y: 62, pitch: 0.06 }); p.gear.visible = true; jet?.set(0.45, 0.6); },
        onUpdate: (k, dt) => {
          if (f.y > 0) { f.y = Math.max(0, f.y - f.v * 0.055 * dt); f.x += f.v * dt; f.pitch = f.y > 4 ? 0.06 : f.y / 4 * 0.06; if (f.y === 0) jet?.set(0.9, 0.7); } // inverseurs de poussée au toucher
          else { f.v = Math.max(14, f.v - 6 * dt); f.x += f.v * dt; f.pitch = 0; }
          pose(f.x, f.y, rz, Math.PI / 2, -f.pitch);
        } },
      { dur: 7, linear: true, pos: P(30, 5, 10), look: P(0, 4, -22), fov: 46, caption: 'ROULAGE', sub: 'VERS LE POSTE CARGO',
        onStart: () => { p.engineSpin = 16; jet?.set(0.3, 0.35); }, onUpdate: k => pose(220 - 120 * k, 0, tz, -Math.PI / 2) },
      { dur: 6, linear: true, pos: () => V(L.stand.x + 24, 2.2, L.stand.z + 26), look: P(0, 5, -18), fov: 40, caption: `BIENVENUE À ${city}`, sub: 'AVION AU POSTE · DÉCHARGEMENT',
        onStart: () => { p.engineSpin = 6; jet?.set(0.12, 0.15); }, onUpdate: k => pose(L.stand.x, 0, L.stand.z - 30 * (1 - k), 0) },
    ]);
    jet?.stop(); p.engineSpin = 0;
    p.setPose(L.stand.x, 0, L.stand.z, 0); p.gear.visible = true; p.group.updateMatrixWorld(true); // à l'arrêt : corps fixe (le personnage peut marcher dans la soute)
    const d = p.panelWorld(); this.player.setPosition(d.x + 3, 0.3, d.z + 2, 0);
  }
}
