// Interface réseau. Seule l'implémentation locale (solo) existe : aucun serveur multijoueur n'est encore écrit.
export class LocalNetwork {
  constructor() { this.online = false; this.peers = new Map(); }
  connect() { return Promise.resolve(false); } // pas de serveur : reste hors ligne
  send() { }
  on() { }
}
