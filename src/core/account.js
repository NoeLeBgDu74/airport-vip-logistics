// Compte joueur. Un compte local (pseudo + couleur) est créé dans le navigateur.
// La connexion Google (Google Identity Services) ne marche qu'avec un identifiant client OAuth
// renseigné dans GOOGLE_CLIENT_ID. Seul le propriétaire du jeu peut le créer, dans Google Cloud Console :
// Identifiants → ID client OAuth → Application Web, en ajoutant l'origine du site en origine autorisée.
// Le jeu n'a pas de serveur : le jeton Google n'est que décodé côté navigateur, pour afficher le nom et
// la photo. Il ne sert pas d'authentification sécurisée et les sauvegardes restent dans ce navigateur.
export const GOOGLE_CLIENT_ID = '';

const KEY = 'avl_account';
export function readAccount() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
export function writeAccount(a) { localStorage.setItem(KEY, JSON.stringify(a)); }
export function signOut() {
  const a = readAccount();
  if (a?.provider === 'google' && window.google?.accounts?.id) google.accounts.id.disableAutoSelect();
  localStorage.removeItem(KEY);
}
export function createLocal(name, color) {
  const a = { provider: 'local', name: name.trim().slice(0, 24) || 'Pilote', color, created: Date.now() };
  writeAccount(a); return a;
}

let gisLoading = null;
function loadGIS() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return gisLoading ??= new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = ok; s.onerror = () => { gisLoading = null; ko(new Error('Script Google inaccessible')); }; document.head.appendChild(s);
  });
}
function decodeJwt(t) {
  const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(decodeURIComponent([...atob(b)].map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
}
// Affiche le bouton officiel « Se connecter avec Google » dans el ; onDone(account) une fois connecté
export async function mountGoogleButton(el, onDone) {
  if (!GOOGLE_CLIENT_ID) return false;
  await loadGIS();
  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: r => {
      const p = decodeJwt(r.credential);
      const a = { provider: 'google', name: p.given_name || p.name || 'Pilote', fullName: p.name, picture: p.picture, sub: p.sub, color: '#ff7a1a', created: Date.now() };
      writeAccount(a); onDone(a);
    },
  });
  google.accounts.id.renderButton(el, { theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'fr' });
  return true;
}
