// Rendu : renderer, scène, caméra, post-traitement (bloom, profondeur de champ en cinématique), qualité
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const QUALITY = {
  basse: { pr: 0.75, shadow: 1024, bloom: false, aa: false },
  moyenne: { pr: 1, shadow: 2048, bloom: true, aa: true },
  haute: { pr: Math.min(1.5, window.devicePixelRatio || 1), shadow: 4096, bloom: true, aa: true },
};

export class Engine {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.95;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 6000);
    this.composer = new EffectComposer(r);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.5, 0.92);
    this.bokeh = new BokehPass(this.scene, this.camera, { focus: 12, aperture: 0.0012, maxblur: 0.008 });
    this.bokeh.enabled = false;
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.bokeh);
    this.composer.addPass(new OutputPass());
    this.quality = 'moyenne';
    addEventListener('resize', () => this.resize());
    this.resize();
  }
  setQuality(q, sun) {
    this.quality = QUALITY[q] ? q : 'moyenne';
    const Q = QUALITY[this.quality];
    this.renderer.setPixelRatio(Q.pr);
    this.bloom.enabled = Q.bloom;
    if (sun) { sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
  }
  setDOF(on, focus = 12, aperture = 0.0012) {
    this.bokeh.enabled = on;
    if (on) { this.bokeh.uniforms.focus.value = focus; this.bokeh.uniforms.aperture.value = aperture; }
  }
  render() { this.composer.render(); }
}
