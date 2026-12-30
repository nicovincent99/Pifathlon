# Pifathlon

Mini-jeux multijoueurs en ligne, de 2 à 10 joueurs, chacun sur son écran.

- `config.js` : nom du jeu et adresse de la base Firebase
- `app.js` : salon, points, classement ; `net.js` : synchronisation
- `retro.js` : Rétroquiz ; `photos.json` : photos (numéro Wikimedia Commons, année, lieu, coordonnées) ; `monde.json` : fond de carte Natural Earth (domaine public) ; `vendor/maplibre` : carte détaillée (BSD), tuiles OpenFreeMap, données OpenStreetMap ; `vendor/leaflet` : photo zoomable et carte de secours (BSD)
- `controle-mots.html` : compare `baratin.json` au Wiktionnaire (genre, nature, définition)
- `controle-photos.html` : page de contrôle des dates, licences et vignettes
- `avatars.js` : les 10 animaux et 10 accessoires (dessins Fluent Emoji, licence MIT)
- `jeux.js` : liste des mini-jeux ; `louche.js` : À la louche ; `gribouille.js` et `mots.js` : Gribouille
- `baratin.js` : Baratin ; `baratin.json` : mots rares (m mot, n nature, d définition, i dessin, k petite phrase). Toujours AJOUTER à la fin, ne jamais retirer ni déplacer une ligne : les joueurs retiennent les mots vus par leur position. `dessins.json` : dessins Fluent Emoji (licence MIT). Les fautes des joueurs sont corrigées par l'API publique de LanguageTool.
- `questions.json` : questions d'À la louche, une par ligne
- `regles-firebase.json` : règles à publier dans la Realtime Database
- Après une modification du code, augmenter `?v=` dans `index.html` et `VERSION` dans `app.js`
