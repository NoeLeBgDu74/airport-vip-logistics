// Démarrage : écran « cliquez », intro studio + chargement en parallèle, puis menu principal en 3D
import { Engine } from './core/engine.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { initRapier } from './core/physics.js';
import { readSettings } from './core/save.js';
import { LOGO_SVG } from './core/textures.js';
import { Game } from './game/game.js';
import { playIntro } from './ui/intro.js';

const TIPS = [
  'Une inspection soignée au départ et à l’arrivée protège votre réputation.',
  'Montez les rampes de la remorque au pas, roues bien dans l’axe.',
  'Une voiture sanglée fait corps avec la remorque : freinez quand même en douceur, elle pèse lourd.',
  'Avec l’argent des contrats, achetez une dépanneuse, des camions, des trains, des bateaux…',
  'Manette : croix bas pour afficher toutes les commandes.',
  'De nuit, pensez aux phares (L) : les clients VIP le remarquent.',
];

const canvas = document.getElementById('view');
const engine = new Engine(canvas);
const input = new Input(canvas);
const audio = new Audio();
const settings = readSettings();
const game = new Game(engine, audio, input, settings);
window.AVL = game; // accès console pour le débogage

const loadingEl = document.getElementById('loading');
loadingEl.innerHTML = `<div class="lg">${LOGO_SVG}<span>NEWGEN STUDIO</span></div><div class="pb"><i id="lpb"></i></div><div class="tip" id="ltip"></div><div class="ttl">VIP CAR LOGISTICS</div>`;
let progress = 0, label = '';
const setProgress = (k, l) => { progress = k; label = l; const b = document.getElementById('lpb'); if (b) b.style.width = (k * 100) + '%'; const t = document.getElementById('ltip'); if (t) t.textContent = l + ' — ' + TIPS[(Date.now() / 6000 | 0) % TIPS.length]; };

let last = performance.now(), ready = false;
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  if (ready) game.update(dt);
  else { // écrans de démarrage : A / Menu de la manette = « appuyez sur une touche »
    input.poll(Math.min(dt, 0.1));
    if (input.hit('KeyE', 'Escape', 'Space')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

async function boot() {
  const splash = document.getElementById('splash');
  await new Promise(res => {
    const go = () => { removeEventListener('keydown', go); splash.removeEventListener('click', go); res(); };
    addEventListener('keydown', go); splash.addEventListener('click', go);
  });
  audio.init();
  splash.classList.add('hidden');
  const loading = (async () => { await initRapier(); await game.load(setProgress); })();
  loading.catch(e => { console.error(e); loadingEl.classList.remove('hidden'); document.getElementById('ltip').textContent = 'Erreur de chargement : ' + e.message; });
  if (!settings.skipIntro) await playIntro(audio);
  let done = false; loading.then(() => { done = true; });
  await new Promise(r => setTimeout(r, 50));
  if (!done) { loadingEl.classList.remove('hidden'); document.getElementById('fade').classList.add('out'); }
  await loading;
  const fade = document.getElementById('fade');
  fade.classList.remove('out'); await new Promise(r => setTimeout(r, 300));
  loadingEl.classList.add('hidden');
  ready = true; game.toMenu();
  setTimeout(() => fade.classList.add('out'), 200);
}
boot();
