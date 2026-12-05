// Ciel dynamique (Sky), soleil + ombres qui suivent la caméra, cycle jour/nuit, brouillard, pluie
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = v => Math.max(0, Math.min(1, v));

export class Environment {
  constructor(engine, envMap) {
    const scene = this.scene = engine.scene; this.engine = engine;
    this.envMap = envMap; scene.environment = envMap;
    const sky = this.sky = new Sky(); sky.scale.setScalar(5000); scene.add(sky);
    const u = sky.material.uniforms; u.turbidity.value = 6; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.82;
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 700;
    const e = 90; s.camera.left = -e; s.camera.right = e; s.camera.top = e; s.camera.bottom = -e; s.bias = -0.0004; s.normalBias = 0.04;
    this.sun.castShadow = true; scene.add(this.sun); scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x3b3426, 0.6); scene.add(this.hemi);
    scene.fog = new THREE.Fog(0xb8c4cf, 300, 2600);
    this.time = 17.2; this.cycle = true; this.speed = 1 / 120; // 1 h de jeu = 2 min réelles
    this.weather = 'clair'; this.rainK = 0; this.wet = 0; this.setting = 'auto'; this.weatherT = 300;
    this.nightMats = []; this.lightObjs = []; this.wetMats = [];
    this.sunDir = new THREE.Vector3();
    this.buildRain();
  }
  // matériaux émissifs qui s'allument la nuit (fenêtres, lampadaires, balises)
  addNight(mat, intensity = 1) { this.nightMats.push([mat, intensity]); }
  addNightLight(light, intensity) { this.lightObjs.push([light, intensity]); }
  addWet(mat) { this.wetMats.push([mat, mat.roughness]); }

  buildRain() {
    const n = 9000, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 80, y = Math.random() * 40, z = (Math.random() - 0.5) * 80;
      p.set([x, y, z, x + 0.05, y - 0.7, z], i * 6);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0.0, depthWrite: false }));
    this.rain.frustumCulled = false; this.scene.add(this.rain);
  }
  setWeather(setting) { this.setting = setting; if (setting !== 'auto') this.weather = setting; }

  update(dt, focus) {
    if (this.cycle) this.time = (this.time + dt * this.speed) % 24;
    // météo automatique : change toutes les ~6 min de jeu réelles
    if (this.setting === 'auto') { this.weatherT -= dt; if (this.weatherT <= 0) { this.weatherT = 240 + Math.random() * 240; this.weather = Math.random() < 0.28 ? 'pluie' : 'clair'; } }
    const rainTarget = this.weather === 'pluie' ? 1 : 0;
    this.rainK += (rainTarget - this.rainK) * Math.min(1, dt * 0.25);
    this.wet += ((this.rainK > 0.3 ? 1 : 0) - this.wet) * dt * (this.rainK > 0.3 ? 0.05 : 0.015);

    // soleil : lever 6h30, coucher 20h30
    const dayT = (this.time - 6.5) / 14; // 0..1 sur la journée
    const elev = Math.sin(Math.PI * dayT) * 58 * Math.PI / 180; // élévation max 58°
    const azim = Math.PI * (0.25 + dayT * 1.2);
    const dir = this.sunDir.set(Math.cos(elev) * Math.cos(azim), Math.sin(elev), Math.cos(elev) * Math.sin(azim));
    const day = clamp01(Math.sin(Math.PI * dayT) * 3 + 0.05);   // 0 nuit -> 1 jour
    const golden = clamp01(1 - Math.abs(Math.sin(elev)) * 4) * day;
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(dir.y > -0.2 ? dir : dir.clone().setY(-0.2));
    u.rayleigh.value = lerp(1.2, 3, golden) * (1 - this.rainK * 0.6);
    u.turbidity.value = 2.5 + this.rainK * 14;
    this.sky.material.uniforms.mieCoefficient.value = 0.0025 + this.rainK * 0.02;

    const sunCol = new THREE.Color().setHSL(0.09 - golden * 0.04, 0.6 * golden + 0.1, 0.92 - golden * 0.2);
    this.sun.color.copy(sunCol);
    this.sun.intensity = Math.max(0, dir.y) > 0 ? lerp(0.4, 2.6, day) * (1 - this.rainK * 0.75) : 0;
    this.sun.castShadow = dir.y > 0.03;
    const moon = 1 - day;
    this.hemi.intensity = lerp(0.1, 0.4, day) * (1 - this.rainK * 0.25) + moon * 0.06;
    this.hemi.color.setHSL(0.6, 0.4, lerp(0.35, 0.82, day));
    this.scene.environmentIntensity = lerp(0.1, 0.7, day) * (1 - this.rainK * 0.3);
    this.engine.renderer.toneMappingExposure = lerp(1.1, 0.78, day);

    const fogDay = new THREE.Color(0x9fb3c6).lerp(new THREE.Color(0xd8b48e), golden * 0.55);
    const fogNight = new THREE.Color(0x0b1018);
    const fog = fogDay.lerp(fogNight, 1 - day).lerp(new THREE.Color(0x6d7680).multiplyScalar(lerp(0.15, 1, day)), this.rainK * 0.7);
    this.scene.fog.color.copy(fog);
    this.scene.fog.near = lerp(450, 160, this.rainK); this.scene.fog.far = lerp(3200, 1500, this.rainK) * lerp(0.6, 1, day);

    const night = clamp01((0.55 - day) * 2.2);
    this.night = night;
    for (const [m, k] of this.nightMats) m.emissiveIntensity = night * k;
    for (const [l, k] of this.lightObjs) { l.intensity = night * k; l.visible = night > 0.02; }
    for (const [m, r] of this.wetMats) m.roughness = lerp(r, 0.25, this.wet);

    // ombres centrées sur la cible (joueur / véhicule)
    if (focus) {
      this.sun.position.copy(focus).addScaledVector(dir, 350);
      this.sun.target.position.copy(focus);
      this.rain.position.set(focus.x, focus.y - 5, focus.z);
    }
    this.rain.material.opacity = this.rainK * 0.45; this.rain.visible = this.rainK > 0.02;
    if (this.rain.visible) { const pos = this.rain.geometry.attributes.position; this.rainOff = ((this.rainOff || 0) + dt * 22) % 40; this.rain.position.y = focus ? focus.y + 20 - this.rainOff : 0; }
  }
  clockString() { const h = Math.floor(this.time), m = Math.floor((this.time - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
}
