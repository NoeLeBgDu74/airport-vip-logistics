// Audio 100 % synthétisé (Web Audio) : moteurs, pneus, impacts, ambiance aéroport, musique générative,
// jingle du logo, annonces aéroportuaires fictives (synthèse vocale du navigateur).
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export class Audio {
  constructor() { this.ctx = null; this.vol = { master: 0.8, music: 0.55, sfx: 0.9 }; this.musicMode = null; this.voice = true; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = C.createGain(); this.master.connect(C.destination);
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    comp.connect(this.master); this.out = comp;
    this.musicBus = C.createGain(); this.musicBus.connect(comp);
    this.sfxBus = C.createGain(); this.sfxBus.connect(comp);
    this.ambBus = C.createGain(); this.ambBus.gain.value = 0; this.ambBus.connect(this.sfxBus);
    this.reverb = C.createConvolver(); this.reverb.buffer = this.impulse(3.2, 2.6);
    const rv = C.createGain(); rv.gain.value = 0.55; this.reverb.connect(rv); rv.connect(comp);
    this.noiseBuf = this.makeNoise(2);
    this.brownBuf = this.makeNoise(4, true);
    this.applyVolumes();
  }
  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master;
    this.musicBus.gain.value = this.vol.music * 0.5;
    this.sfxBus.gain.value = this.vol.sfx;
  }
  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }
  get t() { return this.ctx.currentTime; }

  impulse(sec, decay) {
    const C = this.ctx, n = C.sampleRate * sec, b = C.createBuffer(2, n, C.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  makeNoise(sec, brown = false) {
    const C = this.ctx, n = C.sampleRate * sec, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  noiseSrc(brown = false) { const s = this.ctx.createBufferSource(); s.buffer = brown ? this.brownBuf : this.noiseBuf; s.loop = true; return s; }
  env(g, t0, a, peak, d, end = 0.0001) {
    g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(end, t0 + a + d);
  }

  // --------- Jingle du logo NewGen : souffle montant + impact grave + accord scintillant ---------
  logoSting() {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t;
    const n = this.noiseSrc(), f = C.createBiquadFilter(), g = C.createGain();
    f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(5000, t + 1.9);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
    n.connect(f); f.connect(g); g.connect(this.sfxBus); g.connect(this.reverb); n.start(t); n.stop(t + 2.4);
    const hit = t + 1.95;
    const o = C.createOscillator(), og = C.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(110, hit); o.frequency.exponentialRampToValueAtTime(38, hit + 1.4);
    this.env(og, hit, 0.01, 0.9, 2.2); o.connect(og); og.connect(this.sfxBus); og.connect(this.reverb); o.start(hit); o.stop(hit + 2.5);
    [440, 554.4, 659.3, 880, 1318.5].forEach((fr, i) => {
      const s = C.createOscillator(), sg = C.createGain(); s.type = i % 2 ? 'triangle' : 'sine'; s.frequency.value = fr;
      const st = hit + 0.05 + i * 0.07; this.env(sg, st, 0.04, 0.07, 3.4); s.connect(sg); sg.connect(this.reverb); sg.connect(this.sfxBus); s.start(st); s.stop(st + 3.6);
    });
  }
  whoosh(dur = 1.2, gain = 0.25) {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t, n = this.noiseSrc(), f = C.createBiquadFilter(), g = C.createGain();
    f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.6); f.frequency.exponentialRampToValueAtTime(300, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.sfxBus); g.connect(this.reverb); n.start(t); n.stop(t + dur + 0.1);
  }
  boom(gain = 0.6) {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t, o = C.createOscillator(), g = C.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
    this.env(g, t, 0.01, gain, 1.8); o.connect(g); g.connect(this.sfxBus); g.connect(this.reverb); o.start(t); o.stop(t + 2);
  }

  // --------- Interface ---------
  click() { this.blip(1400, 0.05, 0.06, 'triangle'); }
  hover() { this.blip(2200, 0.03, 0.025, 'sine'); }
  confirm() { this.blip(880, 0.08, 0.08, 'sine'); setTimeout(() => this.blip(1320, 0.12, 0.08, 'sine'), 70); }
  notify() { this.blip(1046, 0.1, 0.05, 'sine'); setTimeout(() => this.blip(1568, 0.16, 0.05, 'sine'), 90); }
  cash() { [1318, 1760, 2093].forEach((f, i) => setTimeout(() => this.blip(f, 0.18, 0.06, 'triangle'), i * 70)); }
  blip(freq, dur, gain, type = 'sine') {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t, o = C.createOscillator(), g = C.createGain();
    o.type = type; o.frequency.value = freq; this.env(g, t, 0.005, gain, dur);
    o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  burst(freq, q, dur, gain, type = 'bandpass') {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t, n = this.noiseSrc(), f = C.createBiquadFilter(), g = C.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q; this.env(g, t, 0.004, gain, dur);
    n.connect(f); f.connect(g); g.connect(this.sfxBus); n.start(t); n.stop(t + dur + 0.05);
  }
  door(close = true) { this.burst(close ? 180 : 900, 0.8, close ? 0.25 : 0.12, close ? 0.7 : 0.25); if (close) setTimeout(() => this.burst(2500, 2, 0.05, 0.15), 30); }
  footstep(run) { this.burst(run ? 700 : 500, 1.2, 0.06, run ? 0.07 : 0.045); }
  strap() { for (let i = 0; i < 6; i++) setTimeout(() => this.burst(3200 + Math.random() * 800, 6, 0.03, 0.25), i * 85); setTimeout(() => this.burst(400, 1, 0.12, 0.25), 560); }
  beep() { this.blip(1800, 0.12, 0.06, 'square'); }
  impact(mag) {
    if (!this.ctx) return;
    const g = clamp(mag / 14, 0.05, 1);
    this.burst(120, 0.7, 0.35 + g * 0.3, 0.9 * g, 'lowpass');
    this.burst(2400, 1.5, 0.12 + g * 0.2, 0.35 * g);
    if (mag > 6) setTimeout(() => this.burst(5000, 3, 0.4, 0.15 * g), 40);
  }
  // Vérin hydraulique (porte cargo, rampe) : bourdonnement + souffle, renvoie stop()
  hydraulic(dur) {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t, o = C.createOscillator(), og = C.createGain(), n = this.noiseSrc(), f = C.createBiquadFilter(), ng = C.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + dur);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.12, t + 0.3); og.gain.setValueAtTime(0.12, t + dur - 0.3); og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 0.6;
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.05, t + 0.4); ng.gain.setValueAtTime(0.05, t + dur - 0.3); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(og); og.connect(this.sfxBus); n.connect(f); f.connect(ng); ng.connect(this.sfxBus);
    o.start(t); n.start(t); o.stop(t + dur + 0.1); n.stop(t + dur + 0.1);
    setTimeout(() => this.burst(150, 1, 0.3, 0.6, 'lowpass'), dur * 1000);
  }

  // Échantillons enregistrés (boucles moteur CC0, voir ASSETS_CREDITS.md)
  async loadSamples() {
    if (!this.ctx) return;
    this.samples = {};
    for (const [k, url] of [['engine', 'assets/sounds/engine_loop_0.wav']]) {
      try { const r = await fetch(url); this.samples[k] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('Son introuvable', url); }
    }
  }
  // Moteur à partir d'un vrai enregistrement : vitesse de lecture = régime, filtre = charge
  createSampleEngine(p) {
    const C = this.ctx, out = C.createGain(); out.gain.value = 0; out.connect(this.sfxBus);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8; lp.connect(out);
    const src = C.createBufferSource(); src.buffer = this.samples.engine; src.loop = true;
    const g1 = C.createGain(); g1.gain.value = 1; src.connect(g1); g1.connect(lp);
    // seconde couche une octave plus bas : donne du corps (V8 / diesel)
    const src2 = C.createBufferSource(); src2.buffer = this.samples.engine; src2.loop = true;
    const g2 = C.createGain(); g2.gain.value = p.body ?? 0.5; src2.connect(g2); g2.connect(lp);
    src.start(0, Math.random()); src2.start(0, Math.random());
    const [r0, r1] = p.rate || [0.55, 2.1];
    return {
      update: (rpm, thr, active, idle = 900, red = 8000) => {
        const t = C.currentTime, k = Math.max(0, Math.min(1, (rpm - idle) / (red - idle)));
        const rate = r0 + (r1 - r0) * k;
        src.playbackRate.setTargetAtTime(rate, t, 0.04); src2.playbackRate.setTargetAtTime(rate * 0.5, t, 0.04);
        lp.frequency.setTargetAtTime((p.cutS || 1800) + thr * (p.cutThrS || 5000) + k * 2000, t, 0.06);
        out.gain.setTargetAtTime(active ? (p.gainS || 0.55) * (0.35 + thr * 0.5 + k * 0.25) : 0, t, 0.12);
      },
      stop: () => { out.gain.setTargetAtTime(0, C.currentTime, 0.1); setTimeout(() => { try { src.stop(); src2.stop(); } catch { } }, 600); },
    };
  }
  // Vrais enregistrements par modèle (Wikimedia Commons, CC BY 3.0 — voir ASSETS_CREDITS.md) :
  // deux boucles découpées dans l'enregistrement (bas régime / haut régime), mélangées selon le régime
  async loadEngineSet(id) {
    if (!this.ctx || !id) return null;
    this.engineSets ??= {};
    if (!(id in this.engineSets)) this.engineSets[id] = (async () => {
      try {
        const get = async n => { const r = await fetch(`assets/sounds/engines/${id}_${n}.ogg`); if (!r.ok) throw 0; return this.ctx.decodeAudioData(await r.arrayBuffer()); };
        const [low, high] = await Promise.all([get('low'), get('high')]); return { low, high };
      } catch { return null; }
    })();
    return this.engineSets[id];
  }
  createDualEngine(p, set) {
    const C = this.ctx, out = C.createGain(); out.gain.value = 0; out.connect(this.sfxBus);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.connect(out);
    const mk = buf => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; const g = C.createGain(); g.gain.value = 0; s.connect(g); g.connect(lp); s.start(0, Math.random() * buf.duration); return [s, g]; };
    const [sL, gL] = mk(set.low), [sH, gH] = mk(set.high);
    return {
      update: (rpm, thr, active, idle = 900, red = 8000) => {
        const t = C.currentTime, k = clamp((rpm - idle) / (red - idle));
        const x = clamp((k - 0.3) / 0.35);                       // fondu bas → haut régime
        sL.playbackRate.setTargetAtTime(0.8 + k * 1.1, t, 0.05);
        sH.playbackRate.setTargetAtTime(0.72 + k * 0.5, t, 0.05);
        gL.gain.setTargetAtTime(Math.cos(x * Math.PI / 2), t, 0.08);
        gH.gain.setTargetAtTime(Math.sin(x * Math.PI / 2), t, 0.08);
        lp.frequency.setTargetAtTime(2200 + thr * 6000 + k * 3000, t, 0.06);  // pied levé = son étouffé
        out.gain.setTargetAtTime(active ? 0.42 * (0.45 + thr * 0.4 + k * 0.25) : 0, t, 0.12);
      },
      stop: () => { out.gain.setTargetAtTime(0, C.currentTime, 0.1); setTimeout(() => { try { sL.stop(); sH.stop(); } catch { } }, 600); },
    };
  }
  // Démarre avec le son générique puis passe au vrai enregistrement du modèle dès qu'il est chargé
  createCarEngine(p, id) {
    const base = this.createEngine(p); if (!base) return null;
    let cur = base;
    const wrap = { update: (...a) => cur.update(...a), stop: () => { wrap.dead = true; cur.stop(); } };
    this.loadEngineSet(id).then(set => { if (!set || wrap.dead) return; const d = this.createDualEngine(p, set); base.stop(); cur = d; });
    return wrap;
  }
  // --------- Moteur de véhicule (profil par véhicule) ---------
  createEngine(p) {
    if (!this.ctx) return null;
    if (this.samples?.engine) return this.createSampleEngine(p);
    const C = this.ctx;
    const out = C.createGain(); out.gain.value = 0; out.connect(this.sfxBus);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.2; lp.connect(out);
    const o1 = C.createOscillator(), o2 = C.createOscillator(), o3 = C.createOscillator();
    o1.type = 'sawtooth'; o2.type = p.type2 || 'square'; o3.type = 'sine';
    const g1 = C.createGain(), g2 = C.createGain(), g3 = C.createGain();
    g1.gain.value = 0.35; g2.gain.value = p.mix2 ?? 0.18; g3.gain.value = 0.5;
    o1.connect(g1); o2.connect(g2); o3.connect(g3); g1.connect(lp); g2.connect(lp); g3.connect(lp);
    // grondement : bruit filtré modulé par le régime
    const n = this.noiseSrc(true), nf = C.createBiquadFilter(), ng = C.createGain();
    nf.type = 'bandpass'; nf.Q.value = 1; ng.gain.value = p.rumble ?? 0.25; n.connect(nf); nf.connect(ng); ng.connect(lp);
    // vibrato d'explosion (cylindres)
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.type = 'square'; lg.gain.value = 0;
    lfo.connect(lg); lg.connect(out.gain);
    [o1, o2, o3, n, lfo].forEach(s => s.start());
    const self = {
      update: (rpm, thr, active) => {
        const t = C.currentTime, f = p.base * (rpm / 1000);
        o1.frequency.setTargetAtTime(f, t, 0.03); o2.frequency.setTargetAtTime(f * (p.ratio2 || 0.5), t, 0.03); o3.frequency.setTargetAtTime(f * 0.5, t, 0.03);
        nf.frequency.setTargetAtTime(f * 2, t, 0.05);
        lp.frequency.setTargetAtTime(p.cut + thr * p.cutThr + rpm * 0.12, t, 0.05);
        lfo.frequency.setTargetAtTime(f * 0.5, t, 0.05); lg.gain.setTargetAtTime(active ? 0.04 + thr * 0.05 : 0, t, 0.1);
        out.gain.setTargetAtTime(active ? (p.gain || 0.22) * (0.45 + thr * 0.55) : 0, t, 0.12);
      },
      stop: () => { out.gain.setTargetAtTime(0, C.currentTime, 0.1); setTimeout(() => [o1, o2, o3, n, lfo].forEach(s => { try { s.stop(); } catch { } }), 600); },
    };
    return self;
  }
  // Crissement de pneus (une seule voix partagée)
  tire(slip) {
    if (!this.ctx) return;
    if (!this.tireN) {
      const C = this.ctx; this.tireN = this.noiseSrc(); const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = 6;
      this.tireG = C.createGain(); this.tireG.gain.value = 0; this.tireN.connect(f); f.connect(this.tireG); this.tireG.connect(this.sfxBus); this.tireN.start();
    }
    this.tireG.gain.setTargetAtTime(clamp(slip) * 0.22, this.t, 0.06);
  }

  // --------- Avion (réacteurs) ---------
  createJet() {
    if (!this.ctx) return null;
    const C = this.ctx, n = this.noiseSrc(), f = C.createBiquadFilter(), g = C.createGain(), o = C.createOscillator(), og = C.createGain();
    f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(this.sfxBus);
    o.type = 'sawtooth'; o.frequency.value = 900; og.gain.value = 0; const hp = C.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 3000; hp.Q.value = 8;
    o.connect(hp); hp.connect(og); og.connect(this.sfxBus); n.start(); o.start();
    return {
      set: (level, pitch = 1) => { const t = C.currentTime; g.gain.setTargetAtTime(level * 0.5, t, 0.3); f.frequency.setTargetAtTime(400 + pitch * 1600, t, 0.3); o.frequency.setTargetAtTime(700 + pitch * 1500, t, 0.3); og.gain.setTargetAtTime(level * 0.03, t, 0.3); },
      stop: () => { g.gain.setTargetAtTime(0, C.currentTime, 0.5); og.gain.setTargetAtTime(0, C.currentTime, 0.5); setTimeout(() => { try { n.stop(); o.stop(); } catch { } }, 3000); },
    };
  }

  // --------- Ambiance aéroport : bourdonnement + passages lointains d'avions ---------
  startAmbience() {
    if (!this.ctx || this.ambOn) return; this.ambOn = true;
    const C = this.ctx, n = this.noiseSrc(true), f = C.createBiquadFilter(), g = C.createGain();
    f.type = 'lowpass'; f.frequency.value = 280; g.gain.value = 0.16; n.connect(f); f.connect(g); g.connect(this.ambBus); n.start();
    const wind = this.noiseSrc(), wf = C.createBiquadFilter(), wg = C.createGain(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.4; wg.gain.value = 0.02;
    wind.connect(wf); wf.connect(wg); wg.connect(this.ambBus); wind.start();
    this.ambTimer = setInterval(() => { if (Math.random() < 0.35) this.distantJet(); }, 9000);
  }
  ambienceLevel(v) { if (this.ambBus) this.ambBus.gain.setTargetAtTime(v, this.t, 1); }
  distantJet() {
    const C = this.ctx, t = this.t, n = this.noiseSrc(true), f = C.createBiquadFilter(), g = C.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(200, t); f.frequency.linearRampToValueAtTime(700, t + 6); f.frequency.linearRampToValueAtTime(150, t + 16);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 6); g.gain.exponentialRampToValueAtTime(0.0001, t + 16);
    n.connect(f); f.connect(g); g.connect(this.ambBus); g.connect(this.reverb); n.start(t); n.stop(t + 16.5);
  }
  // Carillon + annonce vocale fictive
  announce(text) {
    if (!this.ctx) return;
    [659.3, 523.3, 392, 523.3].forEach((fr, i) => setTimeout(() => this.blip(fr, 0.9, 0.07, 'sine'), i * 420));
    if (!this.voice || !('speechSynthesis' in window)) return;
    setTimeout(() => {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 0.95; u.pitch = 1.02; u.volume = 0.55 * this.vol.master * this.vol.sfx;
      const v = speechSynthesis.getVoices().find(v => /fr/i.test(v.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    }, 1900);
  }

  // --------- Musique générative (menu cinématique / jeu discret) ---------
  startMusic(mode) {
    if (!this.ctx || this.musicMode === mode) return;
    this.stopMusic(); this.musicMode = mode; if (!mode) return;
    const prog = mode === 'menu'
      ? [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 64], [55, 59, 62, 67]]
      : [[57, 60, 64], [53, 57, 62], [50, 53, 57], [52, 56, 59]];
    const bar = mode === 'menu' ? 4.8 : 7.5;
    let i = 0, next = this.t + 0.2;
    const sched = () => {
      while (next < this.t + 1.5) { this.playChord(prog[i % prog.length], next, bar, mode); i++; next += bar; }
    };
    sched(); this.musicTimer = setInterval(sched, 400);
  }
  stopMusic() {
    clearInterval(this.musicTimer); this.musicMode = null;
    if (this.musicBus) { const g = this.musicBus.gain, t = this.t; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 1.2); setTimeout(() => this.applyVolumes(), 1300); }
  }
  playChord(notes, t, dur, mode) {
    const C = this.ctx, mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(mode === 'menu' ? 1500 : 900, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(500, t + dur);
    const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(mode === 'menu' ? 0.11 : 0.06, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.5);
    lp.connect(g); g.connect(this.musicBus); g.connect(this.reverb);
    for (const m of notes) for (const det of [-7, 6]) {
      const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 1.6);
    }
    // basse
    const b = C.createOscillator(), bg = C.createGain(); b.type = 'sine'; b.frequency.value = mtof(notes[0] - 24);
    bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.16, t + 1); bg.gain.linearRampToValueAtTime(0.0001, t + dur);
    b.connect(bg); bg.connect(this.musicBus); b.start(t); b.stop(t + dur + 0.1);
    if (mode === 'menu') { // arpège cristallin + pulsation
      const arp = [...notes, notes[1] + 12, notes[2] + 12];
      for (let k = 0; k < 8; k++) {
        const st = t + k * (dur / 8), o = C.createOscillator(), og = C.createGain();
        o.type = 'triangle'; o.frequency.value = mtof(arp[(k * 3) % arp.length] + 12);
        og.gain.setValueAtTime(0.0001, st); og.gain.exponentialRampToValueAtTime(0.035, st + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, st + 0.9);
        o.connect(og); og.connect(this.reverb); og.connect(this.musicBus); o.start(st); o.stop(st + 1);
      }
      for (let k = 0; k < 4; k++) { // pulsation grave type "trailer"
        const st = t + k * (dur / 4), o = C.createOscillator(), og = C.createGain();
        o.frequency.setValueAtTime(60, st); o.frequency.exponentialRampToValueAtTime(40, st + 0.3);
        og.gain.setValueAtTime(0.0001, st); og.gain.exponentialRampToValueAtTime(0.12, st + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, st + 0.5);
        o.connect(og); og.connect(this.musicBus); o.start(st); o.stop(st + 0.6);
      }
    }
  }
}
