# AGENTS.md : create-new-project-express

## Le projet
Nom du paquet : create-new-project-express, à ne pas modifier.
Commande npm (`npm create new-project-express <nom>`) qui génère un projet Express 5 complet.
Point de départ : `bin/index.js`, `src/{cli,generator,validator}.js`, `templates/base/`, `templates/features/`.

## Règles
- JavaScript uniquement, en ESM. Pas de TypeScript.
- Node.js >= 22.
- Messages du CLI, commentaires et README en français.
- Les templates sont de vrais fichiers dans `templates/`. Ne jamais construire du code avec `fonction.toString()` ni insérer des lignes par numéro.
- Scripts compatibles Windows, macOS et Linux (pas de `VAR=x node ...`, pas de `split('/')` sur des chemins, `pathToFileURL` pour les imports dynamiques).
- Versions des dépendances : les vérifier avec `npm view <paquet> version`, ne pas les inventer. Vérifier la compatibilité entre elles.
- Aucun secret réel dans les templates.
- Ne pas publier sur npm, ne pas faire de `git push`.

## Méthode de travail
- Un seul module à la fois. Ne pas commencer le suivant.
- Lire le code concerné avant de modifier, puis annoncer un plan court.
- Ne pas casser ce qui marche : lancer `npm test` avant et après.
- Un module est terminé seulement si ses critères de validation passent réellement (commandes exécutées, pas supposées).
- Finir par un résumé : fichiers modifiés, tests lancés, résultats, points restants.

## Commits
- Faire plusieurs petits commits pendant le travail, jamais un seul à la fin du module.
- Un commit = un seul changement logique (un bug, une fonctionnalité, ses tests).
- Commiter dès qu'une étape marche, après avoir lancé npm test.
- Ne jamais utiliser "git add ." : ajouter les fichiers un par un, puis vérifier avec git status.
- Si un commit dépasse environ 10 fichiers, le découper. Exception : un renommage ou un
  déplacement, qui reste dans son propre commit.
- Messages en français, format "type: description" (feat, fix, test, docs, refactor, chore).
- Avant de coder, annoncer la liste des commits prévus.
- Ne jamais commiter node_modules, .env ni les projets de test générés.
- Ne pas faire de git push et ne pas réécrire les commits existants.