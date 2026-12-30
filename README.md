# Pifathlon

Mini-jeux multijoueurs en ligne, de 2 à 10 joueurs, chacun sur son écran.

- `config.js` : nom du jeu et adresse de la base Firebase
- `app.js` : salon, points, classement ; `net.js` : synchronisation
- `avatars.js` : les 10 animaux et 10 accessoires (dessins Fluent Emoji, licence MIT)
- `jeux.js` : liste des mini-jeux ; `louche.js` : À la louche ; `gribouille.js` et `mots.js` : Gribouille
- `questions.json` : questions d'À la louche, une par ligne
- `regles-firebase.json` : règles à publier dans la Realtime Database
- Après une modification du code, augmenter `?v=` dans `index.html` et `VERSION` dans `app.js`
