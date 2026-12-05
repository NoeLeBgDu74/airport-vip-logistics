# ASSETS_CREDITS — AIRPORT VIP LOGISTICS (NewGen Studio)

Toutes les ressources externes, leur origine et leur licence. Rien n'est présenté comme officiel ou sous licence d'un constructeur.

| Ressource | Fichier | Origine | Licence | Usage dans le jeu |
|---|---|---|---|---|
| Ferrari 458 Italia (Spider), roues/volant séparés | `assets/models/ferrari.glb` + `ferrari_ao.png` | modèle de **vicent091036** (Sketchfab), redistribué dans les exemples officiels three.js (`examples/models/gltf/ferrari.glb`) | **CC-BY 4.0** (attribution obligatoire) | voiture du contrat M001 + voitures exposées (stockage, concession) |
| Mannequin « X Bot » animé (idle, walk, run, agree…) | `assets/models/Xbot.glb` | **Mixamo / Adobe**, via les exemples three.js | licence Mixamo (utilisation libre dans des projets, pas de revente de l'asset seul) | joueur, client, personnel au sol (teintes différentes) |
| Ciel HDRI « Venice Sunset » 1k | `assets/env/venice_sunset_1k.hdr` | **Poly Haven**, via les exemples three.js | **CC0** | reflets / éclairage d'environnement |
| Boucle moteur `loop_0.wav` | `assets/sounds/engine_loop_0.wav` | « racing car engine sound loops » par **domasx2**, OpenGameArt — dérivé d'un enregistrement du domaine public (pdsounds.org) | **CC0** | son moteur de tous les véhicules (hauteur = régime) |
| Boucle moteur `loop_5_0.wav` | `assets/sounds/engine_loop_5_0.wav` | même source | **CC0** | réserve (non utilisée pour l'instant) |
| Camion « LCT 3000 ’95 - Low poly model » (caisse retirée → dépanneuse plateau) | `assets/models/cars/generico-caminhao.glb` | **Daniel Zhabotinsky** (Sketchfab, https://sketchfab.com/3d-models/663a0953c038434a918cb85725c88ffa), fichier repris du dépôt GitHub pedrosoandre/carros | **CC-BY 4.0** | dépanneuse plateau achetable ; le plateau basculant et le treuil sont procéduraux |
| Remorque porte-voiture | — | **procédurale** (code, src/vehicles/trailer.js) : aucun modèle 3D libre trouvé | — | remorque du fourgon |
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

## Voitures clients (modèles réels)

Source : Sketchfab, licence **CC-BY 4.0** (attribution obligatoire), récupérés via la bibliothèque ouverte [pedrosoandre/carros](https://github.com/pedrosoandre/carros) (voir son LICENSE-3D-MODELS.md). Modifications apportées par le jeu au chargement : mise à l'échelle, orientation, découpe des roues, repeinte de la carrosserie.

| Fichier | Modèle original | Auteur | Lien | Licence |
|---|---|---|---|---|
| ferrari-f8.glb | 2020 Ferrari F8 Tributo | Ddiaz Design | https://sketchfab.com/3d-models/8a86c4d634f64f8b8ee836bc93fa6ac8 | CC-BY 4.0 |
| ferrari-roma.glb | 2020 Ferrari Roma | Ddiaz Design | https://sketchfab.com/3d-models/cbc0c13c0fb54fc8bbfa79a9ff99e3aa | CC-BY 4.0 |
| lamborghini-aventador-svj.glb | Lamborghini Aventador SVJ SDC (FREE) | SDC PERFORMANCE | https://sketchfab.com/3d-models/none-784e4656aca649cca55d6b18740a19b2 | CC-BY 4.0 |
| lamborghini-revuelto.glb | Free Lamborghini Revuelto | ALIEEEN | https://sketchfab.com/3d-models/none-cf52245eb68f48daa909c7ad2a8deaa3 | CC-BY 4.0 |
| lamborghini-urus.glb | Lamborghini Urus 2018 | Kai Xiang | https://sketchfab.com/3d-models/none-32964087f5d24c3e90482724ddfc2fef | CC-BY 4.0 |
| rolls-royce-phantom.glb | rollsroyce phantom | Jaggu_wrld | https://sketchfab.com/3d-models/1a2f117c8f1b4324b5a5dd70d38d396b | CC-BY 4.0 |
| rolls-royce-cullinan.glb | Rolls Royce Cullinan | NewViStudios | https://sketchfab.com/3d-models/61f16a1d5be2403abcdd8fa552f730f7 | CC-BY 4.0 |
| bmw-m4-csl.glb | BMW m4 CSL 2023 | Black Snow | https://sketchfab.com/3d-models/none-26d05968e63b4fc28205cbb9abb0ea41 | CC-BY 4.0 |
| bmw-i8.glb | BMW i8 XS 2015 | www.vecarz.com | vecarz | https://sketchfab.com/3d-models/b7108d20560c43e2b0a2d1473b311cfb | CC-BY 4.0 |
| bmw-x5.glb | 2020 BMW X5 M Competition | David_Holiday | https://sketchfab.com/3d-models/9b211d525797457e988c903f67d0b753 | CC-BY 4.0 |
| mercedes-benz-amg-gt.glb | Mercedes Benz AMG GT | Yan Carvalho | https://sketchfab.com/3d-models/661dcab94455463784651a3ebc63cfb9 | CC-BY 4.0 |
| mercedes-benz-mersedes-g63.glb | Mersedes-Benz G63 AMG | Black Snow | https://sketchfab.com/3d-models/none-e5e2a1d2238048a1a494b3df983c16bb | CC-BY 4.0 |
| porsche-911-gt3.glb | Porsche 911 GT3 | ChevroletSS | https://sketchfab.com/3d-models/none-78d5c47ab2554c2592b7e499179a0792 | CC-BY 4.0 |
| mclaren-720s.glb | 2017 Mclaren 720s | _shobh19 | https://sketchfab.com/3d-models/f7bece69400f4640a4a3be746b44998b | CC-BY 4.0 |
| bugatti-chiron.glb | 2023 Bugatti Chiron Profilee | DisneyCars | https://sketchfab.com/3d-models/6da5092ee455446cb050e4c6b4a3ac05 | CC-BY 4.0 |
| aston-martin-db11.glb | Aston Martin db11 | Black Snow | https://sketchfab.com/3d-models/0ce56f01b1ff40b3a4e36bc56873dbc7 | CC-BY 4.0 |
| mercedes-benz-sprinter.glb | Mercedes-Benz Sprinter (fourgon de service, cabine intérieure procédurale ajoutée) | Savelliy 07 | https://sketchfab.com/3d-models/152f62800be34652af0545487129ca2e | CC-BY 4.0 |

## Avion cargo

| Fichier | Modèle | Auteur | Source | Licence |
|---|---|---|---|---|
| jumbo_airliner.glb | Jumbo Wide Body Airliner (747), découpé en jeu : nez relevable, train escamotable | mint.gg (owned artifact) | https://cdn.mint.gg/owned-artifacts/ | CC0 |

## Sons moteur (vrais enregistrements par modèle)

Deux boucles de 2 s (bas et haut régime) ont été découpées dans chaque enregistrement, puis mélangées en jeu selon le régime. Quand le modèle exact n'existait pas, un modèle proche a été pris (indiqué dans la colonne « Enregistrement »).

| Véhicule (id) | Enregistrement | Auteur | Source | Licence |
|---|---|---|---|---|
| ferrari_f8 | Ferrari F8 Tributo | FiExhaust (YouTube) | https://commons.wikimedia.org/wiki/File:Ferrari_F8_Tributo_-_engine_and_exhaust_sound_(YouTube_c-4R7yiua98).opus | CC BY 3.0 |
| ferrari_roma | Ferrari Roma | Hungarian Supercar Spotters (YouTube) | https://commons.wikimedia.org/wiki/File:Ferrari_Roma_-_engine_and_exhaust_sound_(YouTube_Rs9bRm4e3YE).opus | CC BY 3.0 |
| lambo_svj | Lamborghini Aventador SVJ | ePic eXhaust (YouTube) | https://commons.wikimedia.org/wiki/File:Lamborghini_Aventador_SVJ_-_engine_and_exhaust_sound_(YouTube_zqv9zLtHsUM).opus | CC BY 3.0 |
| lambo_revuelto | Lamborghini Aventador SV | Erwin Lindsen (YouTube) | https://commons.wikimedia.org/wiki/File:Lamborghini_Aventador_SV_-_engine_and_exhaust_sound_(YouTube_qll6WBfaXvM).opus | CC BY 3.0 |
| lambo_urus | Lamborghini Urus | Hungarian Supercar Spotters (YouTube) | https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_-_engine_and_exhaust_sound_(YouTube_VohRqzrnZ2U).opus | CC BY 3.0 |
| rolls_phantom | Bentley Flying Spur | AfricaAuddyTech (YouTube) | https://commons.wikimedia.org/wiki/File:Bentley_Flying_Spur_-_engine_and_exhaust_sound_(YouTube_v13IJJNpR4g).opus | CC BY 3.0 |
| bmw_m4csl | BMW M4 Competition | LA VLOGS (YouTube) | https://commons.wikimedia.org/wiki/File:BMW_M4_Competition_-_engine_and_exhaust_sound_(YouTube_cURoZmhp53c).opus | CC BY 3.0 |
| ferrari_458 | Ferrari 458 Speciale | TvdL Films (YouTube) | https://commons.wikimedia.org/wiki/File:Ferrari_458_Speciale_-_engine_and_exhaust_sound_(YouTube_nltPXKAN6BI).opus | CC BY 3.0 |
| rolls_cullinan | Bentley Bentayga | FOUR PIPES ONLY (YouTube) | https://commons.wikimedia.org/wiki/File:Bentley_Bentayga_-_engine_and_exhaust_sound_(YouTube_OjhC7D9RT9M).opus | CC BY 3.0 |
| bmw_i8 | BMW i8 | Erwin Lindsen (YouTube) | https://commons.wikimedia.org/wiki/File:BMW_i8_-_engine_and_exhaust_sound_(YouTube_IzZtX5KCbvs).opus | CC BY 3.0 |
| bmw_x5m | BMW X5 M | Alperen şahin (YouTube) | https://commons.wikimedia.org/wiki/File:BMW_X5_M_-_engine_and_exhaust_sound_(YouTube_sZW0aw9RP8w).opus | CC BY 3.0 |
| amg_gt | Mercedes-Benz AMG GT with Fi Exhaust | FiExhaust (YouTube) | https://commons.wikimedia.org/wiki/File:Mercedes-Benz_AMG_GT_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_7gjJqa_xtV0).opus | CC BY 3.0 |
| g63 | Mercedes-Benz G63 | DEXi (YouTube) | https://commons.wikimedia.org/wiki/File:Mercedes-Benz_G63_-_engine_and_exhaust_sound_(YouTube_gQpcuxAI_6U).opus | CC BY 3.0 |
| porsche_gt3 | Porsche 911 GT3 (997) | ProRallyVids (YouTube) | https://commons.wikimedia.org/wiki/File:Porsche_911_GT3_(997)_-_engine_and_exhaust_sound_(YouTube_3WHXKH_Ouc).opus | CC BY 3.0 |
| mclaren_720s | McLaren 720S with Novitec exhaust | Supercars67 (YouTube) | https://commons.wikimedia.org/wiki/File:McLaren_720S_with_Novitec_exhaust_-_engine_and_exhaust_sound_(YouTube_XfgP-gX7KNg).opus | CC BY 3.0 |
| bugatti_chiron | Bugatti Chiron | aTOz (YouTube) | https://commons.wikimedia.org/wiki/File:Bugatti_Chiron_-_engine_and_exhaust_sound_(YouTube_BtBU0O3j_ZE).opus | CC BY 3.0 |
| aston_db11 | Aston Martin DB11 | Automotive Shots (YouTube) | https://commons.wikimedia.org/wiki/File:Aston_Martin_DB11_-_engine_and_exhaust_sound_(YouTube_w8H8cAKQeeU).opus | CC BY 3.0 |
| van_sprinter | racing car engine sound loops | domasx2 | https://opengameart.org/content/racing-car-engine-sound-loops | CC0 |
