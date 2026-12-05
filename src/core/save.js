// Sauvegardes locales (localStorage) : 3 emplacements + paramètres
const KEY = 'avl_save_', SET = 'avl_settings';
export const SLOTS = 3;

export function newProfile(companyName = 'NewGen VIP Logistics') {
  return {
    version: 1, company: companyName, created: Date.now(), saved: Date.now(), playtime: 0,
    money: 25000, revenue: 0, expenses: 0, salaries: 0, reputation: 3.0, ratings: [],
    completed: {},             // { missionId: { count, bestStars } }
    vehicles: ['van_newgen'],  // véhicules professionnels possédés
    trucks: [], employees: [], upgrades: [], fleet: [],  // fleet : moyens de transport achetés (voir game/fleet.js)
    flags: { introSeen: false, hqSeen: false },
    timeOfDay: 17.2, ledger: [], // historique des opérations
  };
}
export function readSlot(i) { try { return JSON.parse(localStorage.getItem(KEY + i)); } catch { return null; } }
export function writeSlot(i, data) { data.saved = Date.now(); localStorage.setItem(KEY + i, JSON.stringify(data)); }
export function deleteSlot(i) { localStorage.removeItem(KEY + i); }
export function lastSlot() {
  let best = -1, t = 0;
  for (let i = 0; i < SLOTS; i++) { const s = readSlot(i); if (s && s.saved > t) { t = s.saved; best = i; } }
  return best;
}
export const defaultSettings = { quality: 'moyenne', master: 0.8, music: 0.55, sfx: 0.9, sens: 1, weather: 'auto', skipIntro: false, voice: true, dayCycle: true };
export function readSettings() { try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem(SET)) }; } catch { return { ...defaultSettings }; } }
export function writeSettings(s) { localStorage.setItem(SET, JSON.stringify(s)); }
