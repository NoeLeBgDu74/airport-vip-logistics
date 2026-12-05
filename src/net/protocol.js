// Protocole prévu pour le futur multijoueur (non utilisé tant qu'aucun serveur n'existe)
export const MSG = {
  HELLO: 'hello',             // { playerId, company }
  PLAYER_STATE: 'player',     // { id, x, y, z, yaw, anim, vehicleId|null }
  VEHICLE_STATE: 'vehicle',   // { id, x, y, z, qx, qy, qz, qw, speed, lights }
  CONTRACT_UPDATE: 'contract',// { contractId, step, participants[] }
  ECONOMY: 'economy',         // { companyId, money, reputation } (serveur autoritaire)
};
