# Aérovia

**Jouer en ligne : https://filippi.github.io/twist/**

Le décor peint `vallee.png` a été généré par une IA.

Ouvrir index.html dans un navigateur WebGL 2. Le jeu fonctionne hors connexion, sans serveur. Les six chapitres sont accessibles par le bouton à quatre cases. Les chapitres terminés sont mémorisés dans le navigateur lorsque le stockage local est disponible.

Pio avance seul jusqu’à la coupure. Glisser sur le décor ou utiliser les touches fléchées. Superposer les deux anneaux. Dans les passages verticaux, placer l’anneau de Pio sur le petit cercle de visée. Dans le chapitre III, aligner les deux repères derrière le pilier. La porte jaune marque l’arrivée.

I donne la direction du geste. R recommence. H cache ou affiche les commandes. F immobilise la vue pour une photo par tracé de chemins avec quatre rebonds et jusqu’à 128 échantillons. Le calcul demande une carte compatible EXT_color_buffer_float. F ou Échap reprend la partie. Le fond et les particules sont composés séparément. Le mode photo ne reprend pas les contours vectoriels.

## Sources

- game.js gère les contrôles, les six parcours, la caméra et les transitions.
- geometry.js calcule la projection orthographique et la distance des deux cibles dans le plan de la caméra. Le monde est euclidien. Les coordonnées sont en unités de jeu, les angles en radians.
- Un segment [dx,dz] décrit une poutre. [dx,dz,dy] décrit un escalier. [azimut,élévation,profondeur,dénivelé] définit une coupure dont on déduit le point d’arrivée. La traversée s’enclenche sous 0,19 unité de distance projetée.
- ink.js produit les volumes et leurs arêtes. art.js contient Pio et le premier décor industriel expérimental. sky.js compose le ciel et les particules.
- npm ci puis sh build.sh reconstruit aerovia.js. Pour les tests avec Chromium, installer le navigateur de Playwright puis lancer node check.cjs et node check.cjs photo. Le premier test accélère le temps de marche et effectue les gestes de souris des neuf raccords.

Code original sous licence MIT. Voir THIRD_PARTY.txt pour les bibliothèques. Le projet indépendant L-Echo a servi de référence documentaire pour les connexions variables. Aucun code, modèle ou niveau de ce projet n’est intégré au jeu.

https://code.google.com/archive/p/l-echo/
https://storage.googleapis.com/google-code-archive-source/v2/code.google.com/l-echo/source-archive.zip

## Les mondes repliés (prototype)

**Jouer : https://filippi.github.io/twist/mondes/**

Cinq énigmes avec Fil, un personnage d’un seul trait. On replie le même niveau en plan, anneau, ruban de Möbius, sphère ou tore ; la lumière est une radiosité calculée dans le navigateur. Sources dans `mondes/` ; `node mondes/solve.test.mjs` vérifie que chaque niveau ne s’ouvre que de la façon prévue.
