import { fleetTick } from './fleet.js';
// Entreprise : trésorerie, chiffre d'affaires, dépenses, salaires périodiques, réputation, historique
export class Company {
  constructor(profile, hooks = {}) { this.p = profile; this.hooks = hooks; this.dayAcc = 0; }
  get money() { return this.p.money; }
  get reputation() { return this.p.reputation; }
  income(amount, label) {
    this.p.money += amount; this.p.revenue += amount;
    this.log(label, amount); this.hooks.onMoney?.(amount, label);
  }
  expense(amount, label, kind = 'expenses') {
    amount = Math.round(amount); if (amount <= 0) return;
    this.p.money -= amount; this.p[kind] = (this.p[kind] || 0) + amount;
    this.log(label, -amount); this.hooks.onMoney?.(-amount, label);
  }
  log(label, amount) { this.p.ledger.unshift({ t: Date.now(), label, amount }); this.p.ledger.length = Math.min(this.p.ledger.length, 40); }
  rate(score) { // score /5 du client -> réputation
    this.p.ratings.push(Math.round(score * 10) / 10);
    const delta = (score - 3) * 0.12;
    this.p.reputation = Math.max(0, Math.min(5, this.p.reputation + delta));
    return delta;
  }
  // Salaires prélevés à chaque journée de jeu écoulée 
  tick(gameHours) {
    this.dayAcc += gameHours; let dayEnded = false;
    if (this.dayAcc >= 24) {
      this.dayAcc -= 24; dayEnded = true;
      const total = this.p.employees.reduce((s, e) => s + (e.salary || 0), 0);
      if (total > 0) this.expense(total, 'Salaires journaliers', 'salaries');
    }
    fleetTick(this, gameHours, dayEnded); // moyens de transport achetés : livraisons automatiques + entretien
  }
}
