# Fil Rouge — guide de visionnage MCU

PWA sans dépendance : films et séries classés par saga et phase, importance ou année, et filtrables par intrigue.

## Installer sur un téléphone

- **Pixel / Android (Chrome)** : ouvrir le lien, puis Réglages → « Installer l'application ».
- **iPhone (Safari)** : ouvrir le lien, puis Partager → « Sur l'écran d'accueil ».

## Envoyer le lien

Bouton **Partager** en haut du catalogue, ou Réglages → « Envoyer le lien ». Le message joint les étapes d'installation.

## Modifier la liste (auteur)

1. Créer un jeton GitHub : *Settings → Developer settings → Fine-grained tokens*, limité à ce seul dépôt, avec **Contents : Read and write**.
2. Dans l'app : Réglages → « Mode éditeur », coller le jeton, « Enregistrer la connexion ».
3. Ajouter, modifier ou supprimer (bouton **+**, fiche d'un titre, crayon d'une intrigue). Les changements restent en brouillon.
4. Toucher **Publier**. Tout le monde reçoit la liste 1 à 2 minutes plus tard.

L'emplacement « Quoi voir pour comprendre Doomsday » apparaît en tête de l'onglet Intrigues en mode éditeur, tant que l'intrigue n'existe pas.

Les explications et commentaires sont masqués chez le lecteur jusqu'à ce qu'il les touche. Les noms et descriptions des intrigues restent visibles : écrivez-les sans spoiler.

Le jeton reste dans le stockage de votre appareil. Ne le saisissez pas sur un appareil partagé.

## Mises à jour

- **Liste** : `data/catalogue.json`, rechargée à l'ouverture, au retour dans l'app et toutes les 5 minutes.
- **Application** : chaque envoi sur `main` redéploie le site. La version est calculée d'après le code ; l'app s'actualise au lancement ou en arrière-plan.

## Développement

```powershell
node tools/serve.mjs
```

- `node tools/check.mjs` : vérifie la liste.
- `node tools/build.mjs` : prépare `dist/`.
- `node tools/make-icons.mjs` : redessine les icônes.

Guide non officiel, sans lien avec Marvel ou Disney.
