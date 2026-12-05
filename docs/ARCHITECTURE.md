# Architecture — AIRPORT VIP LOGISTICS

```
index.html / style.css         page, HUD, panneaux (DOM)
serve.js                       serveur statique local (Node, port 8210)
src/main.js                    démarrage : écran « cliquez », intro + chargement, menu
src/core/                      engine (rendu + post-traitement), input, audio, physics (Rapier), assets, save, textures
src/world/                     layout (plan unique), environment (ciel, jour/nuit, pluie), airport, city, cargoPlane, ambient
src/vehicles/                  catalog (données), vehicle (physique + dégâts + son), vanModel
src/player/                    player (personnage + contrôleur), cameraRig
src/game/                      game (orchestrateur), missions (+ script M001), missionsData, company, cinematics
src/ui/                        intro, menu, hud, panels, map (GPS + itinéraire Dijkstra)
src/net/                       préparation du multijoueur (non fonctionnel, voir ci-dessous)
```

## Ajouter une zone / un aéroport
Toutes les coordonnées vivent dans `src/world/layout.js` (zones, graphe routier pour le GPS). Une nouvelle zone = un module `build<Zone>(ctx)` qui reçoit `{ scene, phys, env }`, ajoute ses meshes (via `Batch` pour regrouper les appels de rendu) et ses colliders.

## Ajouter un véhicule
Une entrée dans `src/vehicles/catalog.js` (masse, puissance, adhérence, suspension, son, liste de GLB à essayer). Les roues sont détectées automatiquement dans le GLB (`wheel_fl/fr/rl/rr`).

## Camions transporteurs (prochaine étape)
Le mécanisme d'arrimage existe déjà : `Vehicle.lockTo(group)` rend une voiture cinématique et solidaire d'un support mobile (utilisé pour la soute de l'avion). Un porte-voitures réutilisera exactement ce principe sur son plateau.

## Multijoueur (préparé, NON implémenté)
- `src/net/protocol.js` définit les messages prévus (état joueur, état véhicule, contrats partagés).
- `src/net/network.js` expose une interface `Network` avec une seule implémentation réelle : `LocalNetwork` (solo, aucun échange).
- Aucun serveur n'existe encore. La prochaine étape : un serveur Node WebSocket autoritaire pour les contrats et l'économie, avec interpolation des véhicules distants. Tant qu'il n'est pas écrit et testé, le jeu ne prétend pas être multijoueur.
