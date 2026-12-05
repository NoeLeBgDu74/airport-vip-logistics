// Chargement des ressources (GLB, HDR) avec progression et remplacement automatique si un fichier manque
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const manager = new THREE.LoadingManager();
const gltf = new GLTFLoader(manager);
const draco = new DRACOLoader(manager); draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');
gltf.setDRACOLoader(draco); gltf.setMeshoptDecoder(MeshoptDecoder); // modèles compressés (Meshopt)
const cache = new Map();

export async function exists(url) {
  try { const r = await fetch(url, { method: 'HEAD' }); return r.ok; } catch { return false; }
}
export function loadGLB(url) {
  if (!cache.has(url)) cache.set(url, gltf.loadAsync(url));
  return cache.get(url);
}
// Essaie une liste d'URL et renvoie la première disponible { gltf, url, fallback }
export async function loadFirst(urls) {
  for (let i = 0; i < urls.length; i++) {
    if (await exists(urls[i])) return { gltf: await loadGLB(urls[i]), url: urls[i], fallback: i > 0 };
  }
  return null;
}
export function loadHDR(url) { return new RGBELoader(manager).loadAsync(url); }
