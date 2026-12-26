# Chechen Latin Script — site web

Convertisseur **cyrillique tchétchène ⇄ latin (1992)**, un projet de LinguaCE : <https://linguace.github.io/chechen-latin-script-web/>

- La conversion est faite par le serveur de LinguaCE, **avec l'accord du visiteur**. Le texte n'est pas conservé. Le moteur de conversion est privé : il n'est pas dans ce dépôt.
- 8 langues d'interface, lettres latines à toucher, partage, bouton « Signaler » (formulaire Google, envoyé seulement par la personne).
- Lecture d'image dans le navigateur (l'image n'est jamais envoyée ; seul le texte lu est corrigé par le serveur) et suggestions de mots facultatives, avec un accord séparé.
- Le site peut être installé sur l'écran d'accueil. Il s'ouvre hors ligne, mais convertir demande Internet.
- Les visites sont comptées de façon anonyme avec GoatCounter, sans cookie (`tools/config.json` ; code vide : aucun comptage).

© 2026 LinguaCE, tous droits réservés : voir `LICENSE.txt`. Contact : linguachechen@gmail.com

## Contenu

| Dossier | Rôle |
|---|---|
| `docs/` | Le site publié, **généré** : ne pas le modifier à la main. |
| `tools/` | Les sources du site, et `build.cjs` qui génère `docs/` à partir de l'extension. |
| `tests/` | Les essais dans un vrai Chrome. |

## Mettre à jour

```bash
node tools/build.cjs "chemin/vers/le/dossier/de/l-extension"
node tests/browser.cjs
```

La fabrication s'arrête si un fichier du moteur se trouve dans `docs/`. Les essais utilisent le vrai serveur ; `CLS_SERVEUR` (adresse) permet d'en essayer un autre.
