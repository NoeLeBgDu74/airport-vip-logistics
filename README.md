# AIRPORT VIP LOGISTICS — NewGen Studio

Simulateur de logistique automobile de luxe en 3D (Three.js + Rapier), pour PC Windows, usage personnel.

**Jouer en ligne : https://noelebgdu74.github.io/airport-vip-logistics/**

## Lancer en local
- Double-cliquer sur `lancer.bat`, **ou** `npm start` (= `node serve.js 8210`), puis ouvrir http://localhost:8210
- Une connexion Internet est nécessaire (Three.js, Rapier et le décodeur Draco viennent du CDN jsDelivr).

## Version jouable 0.1 — ce qui fonctionne vraiment
- Intro studio NewGen animée (logo, jingle, carton-titre), passable ; menu principal sur une scène 3D animée de l'aéroport
- 3 emplacements de sauvegarde (localStorage) + sauvegarde automatique après chaque contrat ; paramètres (qualité, météo, cycle jour/nuit, volumes, sensibilité)
- Aéroport : piste avec balisage, taxiway, aire de trafic, terminal cargo, hangars, tour, siège de l'entreprise, stockage, parking camions, clôture ; route, rond-point, quartier d'affaires, Villa Azur, concession
- Personnage (marche, course, 1re / 3e personne) ; fourgon de service garé juste à côté du point d'apparition
- Conduite physique (Rapier raycast vehicle) : boîte auto, marche arrière, frein à main, carburant, dégâts avec déformation de carrosserie, phares, vrai son moteur enregistré
- Caméras : extérieure (orbite souris), habitacle, transitions fluides, anticollision
- **Contrats A → B** : borne → lieu de départ (cinématique) → dialogue client → inspection → clés → la voiture est chargée au treuil sur la remorque attelée au fourgon (vraie physique : rotule d'attelage, 4 roues suspendues, poids de la voiture) → trajet chronométré → déchargement → remise des clés au destinataire → note et paiement. 6 contrats débloqués l'un après l'autre.
- **Entreprise** : embauche (convoyeurs, chauffeurs poids lourd, cheminots, marins, pilotes) et achat de moyens de transport (fourgons, camion 8 places, train porte-autos, navire roulier, avion cargo) qui enchaînent des livraisons automatiques ; salaires et entretien prélevés chaque jour de jeu.
- Vie de l'aéroport : tracteurs à bagages, personnel au sol, avions qui décollent / atterrissent, annonces vocales fictives, cycle jour/nuit, pluie

## Commandes
| Action | Touche |
|---|---|
| Se déplacer | Z Q S D |
| Courir | Maj |
| Caméra | souris (cliquer pour capturer, ou maintenir un bouton et glisser) · molette = distance |
| Interagir | E |
| Monter / descendre | F |
| Vue (1re/3e personne, intérieur/extérieur) | V |
| Frein à main | Espace |
| Phares | L |
| Redresser le véhicule | R |
| Tablette entreprise | Tab |
| Pause | Échap |
| Passer une cinématique | Espace |

## Pas encore implémenté (architecture prête, rien n'est simulé)
Camions porte-voitures, recrutement d'employés (la paie quotidienne existe déjà), contrats M002–M006, achats, multijoueur — voir `docs/ARCHITECTURE.md`.

## Crédits
Voir `ASSETS_CREDITS.md` (Ferrari 458 par vicent091036 CC-BY 4.0, mannequin Mixamo, HDRI Poly Haven CC0, sons moteur domasx2 CC0).
