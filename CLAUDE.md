# Fil Rouge — notes de projet

PWA de visionnage du MCU : l'auteur crée et modifie les données, les utilisateurs les lisent. Parler à l'auteur en français.

En ligne : https://juliendescloux-cyber.github.io/fil-rouge/ (GitHub Pages, déployé à chaque envoi sur `main`).

## Choix de l'auteur

- Pensée d'abord pour Pixel et iPhone, installable ; marges et couleurs tiennent compte des barres système.
- Design et animations Material 3 Expressive.
- Aucun spoiler visible : toute explication ou tout commentaire est masqué jusqu'au toucher, et absent de la page avant.
- Un seul critère de valeur, l'**importance** (globale et par intrigue). La « pertinence » et les rôles Tournant/Avancée/Indice ont été retirés à sa demande.
- Catalogue par défaut : liste simple par saga puis phase ; phases repliables, sagas masquables.
- Sur mobile, les choix s'ouvrent en plein écran (jamais de `<select>`), avec ajout de plusieurs titres d'un coup.
- L'intrigue « Quoi voir pour comprendre Doomsday » est la sienne : ne pas la remplir à sa place.
- Mises à jour OTA sans friction ; thème système, clair, sombre ou selon le soleil.
- Partage du lien depuis l'application, avec la marche à suivre d'installation.

## Données

`data/catalogue.json` appartient à l'auteur, qui publie dedans depuis l'application.

- Toujours `git pull` avant d'y toucher, et ne pas changer son contenu sans demande.
- Changer `updatedAt` à chaque modification faite hors de l'application, sinon les appareils gardent leur copie.
- Un changement de format doit rester lisible pour les anciens fichiers et brouillons (voir `migrate` dans `js/store.js`).

## Code

HTML, CSS et modules JavaScript sans dépendance. Toute valeur affichée passe par `html` (`js/ui.js`), qui l'échappe.

- `node tools/serve.mjs` : serveur local sur le port 4173.
- `node tools/check.mjs` : vérifie la liste (bloque le déploiement si elle est cassée).
- `node tools/build.mjs` : prépare `dist/` et calcule la version d'après le code.
- Un nouveau fichier à mettre hors-ligne s'ajoute à `FILES` dans `sw.js`.

Ne jamais écrire de jeton ni d'information personnelle dans ce dépôt public.

## Tests

Vérifier au format téléphone. Le brouillon de l'auteur est stocké dans son navigateur : tester sur une autre origine (`127.0.0.1` au lieu de `localhost`) pour ne pas l'effacer. L'application n'a pas encore été essayée sur un vrai Pixel ou iPhone.
