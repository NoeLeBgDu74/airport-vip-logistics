// Développement de l'entreprise : on embauche du personnel et on achète des moyens de transport.
// Chaque moyen tourne tout seul (livraisons automatiques) s'il a son équipage complet : il rapporte de
// l'argent à chaque trajet terminé et coûte un entretien journalier. Les salaires sont prélevés chaque jour.
// Les durées sont en heures de jeu, les montants en euros.

export const ROLES = {
  convoyeur: { name: 'Convoyeur (permis BE)', salary: 160, hire: 500 },
  poidslourd: { name: 'Chauffeur poids lourd (permis CE)', salary: 230, hire: 1500 },
  cheminot: { name: 'Conducteur de train (licence ferroviaire)', salary: 260, hire: 3000 },
  marin: { name: 'Officier de marine marchande', salary: 320, hire: 5000 },
  pilote: { name: 'Pilote cargo (ATPL)', salary: 700, hire: 12000 },
};

export const FLEET = {
  fourgon: { name: 'Fourgon + remorque porte-voiture', icon: '🚐', price: 65000, cap: 1, trip: 3, revenue: 3200, upkeep: 90, crew: { convoyeur: 1 }, rep: 0,
    desc: 'Comme le vôtre : une voiture par trajet, livraisons locales.' },
  camion: { name: 'Camion porte-voitures 8 places', icon: '🚛', price: 185000, cap: 8, trip: 8, revenue: 16500, upkeep: 380, crew: { poidslourd: 1 }, rep: 3.2,
    desc: 'Semi-remorque à deux étages : livraisons régionales groupées.' },
  train: { name: 'Rame de wagons porte-autos', icon: '🚆', price: 950000, cap: 40, trip: 20, revenue: 78000, upkeep: 2600, crew: { cheminot: 2, convoyeur: 2 }, rep: 3.6,
    desc: 'Location longue durée de 4 wagons à deux niveaux et d’un sillon : trajets nationaux.' },
  bateau: { name: 'Navire roulier (RoRo)', icon: '🚢', price: 3200000, cap: 120, trip: 72, revenue: 310000, upkeep: 9000, crew: { marin: 4, convoyeur: 4 }, rep: 4.0,
    desc: 'Affrètement d’un car-carrier : exportation outre-mer.' },
  avion: { name: 'Avion cargo (affrètement 747-8F)', icon: '✈️', price: 7500000, cap: 6, trip: 14, revenue: 260000, upkeep: 22000, crew: { pilote: 2, convoyeur: 2 }, rep: 4.4,
    desc: 'Convoyage express de supercars entre continents, clientèle VIP.' },
};

// Véhicules personnels : on les conduit soi-même pour les contrats (garés au parking du siège)
export const PERSONAL = {
  truck_plateau: { name: 'Dépanneuse plateau LCT 3000', icon: '🚚', price: 48000, rep: 0,
    desc: 'Plateau basculant + treuil : la voiture est hissée sans rampes, idéal pour les voitures très basses. Plus lourde et plus lente que le fourgon.' },
};
export function buyPersonal(company, id) {
  const p = company.p, P = PERSONAL[id]; if (!P) return 'Inconnu.';
  p.owned ??= [];
  if (p.owned.includes(id)) return 'Vous possédez déjà ce véhicule.';
  if (p.reputation < P.rep) return `Réputation insuffisante : ${P.rep.toFixed(1)} ★ requises.`;
  if (p.money < P.price) return 'Trésorerie insuffisante.';
  company.expense(P.price, `Achat : ${P.name}`); p.owned.push(id); return null;
}
export function sellPersonal(company, id) {
  const p = company.p, i = (p.owned || []).indexOf(id); if (i < 0) return;
  p.owned.splice(i, 1); company.income(Math.round(PERSONAL[id].price * 0.6), `Revente : ${PERSONAL[id].name}`);
}

const FIRST = ['Lucas', 'Emma', 'Hugo', 'Léa', 'Nathan', 'Chloé', 'Yanis', 'Inès', 'Karim', 'Sofia', 'Malik', 'Camille', 'Théo', 'Jade', 'Rayan', 'Manon', 'Adam', 'Sarah', 'Noah', 'Lina'];
const LAST = ['Martin', 'Bernard', 'Dubois', 'Moreau', 'Laurent', 'Garcia', 'Roux', 'Fournier', 'Mercier', 'Bonnet', 'Lambert', 'Diallo', 'Benali', 'Rossi', 'Nguyen', 'Petit'];
const pick = a => a[(Math.random() * a.length) | 0];

export function ensureFleet(p) { p.fleet ??= []; p.employees ??= []; return p; }

// Équipage : on répartit les employés sur les moyens dans l'ordre d'achat ; un moyen sans équipage complet est à l'arrêt
export function crewStatus(p) {
  ensureFleet(p);
  const free = {}; for (const e of p.employees) free[e.role] = (free[e.role] || 0) + 1;
  return p.fleet.map(f => {
    const need = FLEET[f.type].crew, ok = Object.entries(need).every(([r, n]) => (free[r] || 0) >= n);
    if (ok) for (const [r, n] of Object.entries(need)) free[r] -= n;
    return { f, ok, need };
  });
}

export function hire(company, role) {
  const p = ensureFleet(company.p), R = ROLES[role]; if (!R) return null;
  if (p.money < R.hire) return 'Trésorerie insuffisante pour les frais de recrutement.';
  company.expense(R.hire, `Recrutement : ${R.name}`);
  p.employees.push({ name: `${pick(FIRST)} ${pick(LAST)}`, role, roleName: R.name, salary: R.salary, level: 1, hired: Date.now() });
  return null;
}
export function fire(company, idx) { const p = ensureFleet(company.p); p.employees.splice(idx, 1); }

export function buy(company, type) {
  const p = ensureFleet(company.p), F = FLEET[type]; if (!F) return 'Inconnu.';
  if (p.reputation < F.rep) return `Réputation insuffisante : ${F.rep.toFixed(1)} ★ requises.`;
  if (p.money < F.price) return 'Trésorerie insuffisante.';
  company.expense(F.price, `Achat : ${F.name}`);
  p.fleet.push({ type, hAcc: 0, trips: 0, earned: 0, bought: Date.now() });
  return null;
}
export function sell(company, idx) {
  const p = ensureFleet(company.p), f = p.fleet[idx]; if (!f) return;
  const v = Math.round(FLEET[f.type].price * 0.6);
  p.fleet.splice(idx, 1); company.income(v, `Revente : ${FLEET[f.type].name}`);
}

// Avance le temps de jeu : trajets terminés → recettes (selon la réputation), entretien chaque jour
export function fleetTick(company, gameHours, dayEnded) {
  const p = ensureFleet(company.p);
  for (const { f, ok } of crewStatus(p)) {
    const F = FLEET[f.type];
    if (dayEnded) company.expense(F.upkeep, `Entretien : ${F.name}`, 'expenses');
    if (!ok) continue;
    f.hAcc += gameHours;
    while (f.hAcc >= F.trip) {
      f.hAcc -= F.trip; f.trips++;
      const gain = Math.round(F.revenue * (0.75 + p.reputation * 0.06) * (0.9 + Math.random() * 0.2) / 10) * 10;
      f.earned += gain; company.income(gain, `${F.icon} Livraison automatique · ${F.name} (${F.cap} voiture${F.cap > 1 ? 's' : ''})`);
    }
  }
}
