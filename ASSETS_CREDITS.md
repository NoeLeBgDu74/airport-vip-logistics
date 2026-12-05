# ASSETS_CREDITS — AIRPORT VIP LOGISTICS (NewGen Studio)

Toutes les ressources externes, leur origine et leur licence. Rien n'est présenté comme officiel ou sous licence d'un constructeur.

| Ressource | Fichier | Origine | Licence | Usage dans le jeu |
|---|---|---|---|---|
| Ferrari 458 Italia (Spider), roues/volant séparés | `assets/models/ferrari.glb` + `ferrari_ao.png` | modèle de **vicent091036** (Sketchfab), redistribué dans les exemples officiels three.js (`examples/models/gltf/ferrari.glb`) | **CC-BY 4.0** (attribution obligatoire) | voiture du contrat M001 + voitures exposées (stockage, concession) |
| Mannequin « X Bot » animé (idle, walk, run, agree…) | `assets/models/Xbot.glb` | **Mixamo / Adobe**, via les exemples three.js | licence Mixamo (utilisation libre dans des projets, pas de revente de l'asset seul) | joueur, client, personnel au sol (teintes différentes) |
| Ciel HDRI « Venice Sunset » 1k | `assets/env/venice_sunset_1k.hdr` | **Poly Haven**, via les exemples three.js | **CC0** | reflets / éclairage d'environnement |
| Boucle moteur `loop_0.wav` | `assets/sounds/engine_loop_0.wav` | « racing car engine sound loops » par **domasx2**, OpenGameArt — dérivé d'un enregistrement du domaine public (pdsounds.org) | **CC0** | son moteur de tous les véhicules (hauteur = régime) |
| Boucle moteur `loop_5_0.wav` | `assets/sounds/engine_loop_5_0.wav` | même source | **CC0** | réserve (non utilisée pour l'instant) |
| Three.js 0.170 | CDN jsDelivr | mrdoob et contributeurs | MIT | moteur 3D |
| Rapier 3D 0.14 (compat) | CDN jsDelivr | Dimforge | Apache 2.0 | physique, véhicules, personnage |

## Modèles provisoires (procéduraux, créés par NewGen Studio)
Créés en code faute de modèle libre de qualité ; à remplacer par des GLB dès qu'ils sont disponibles :
- **Avion cargo** type 747-8F (nez basculant, rampe, soute) — `src/world/cargoPlane.js`
- **Fourgon de service NewGen** — `src/vehicles/vanModel.js`
- **Bâtiments, hangars, tour, villa, concession, tracteurs à bagages** — `src/world/*.js`

## Emplacements prévus pour de vrais modèles
- `assets/models/cars/lamborghini_huracan.glb` : s'il existe, le contrat M001 utilise automatiquement une **Lamborghini Huracán EVO** au lieu de la Ferrari. Le GLB doit avoir des nœuds de roues nommés `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr` (sinon des roues procédurales sont ajoutées) et une peinture dont le matériau s'appelle `Body_Color` ou `paint`.

## Sons synthétisés
Ambiance aéroport, musique du menu et du jeu, jingle du logo, crissements, chocs, vérins hydrauliques, sangles : générés en temps réel (Web Audio). Annonces aéroportuaires : synthèse vocale du système (textes fictifs).
