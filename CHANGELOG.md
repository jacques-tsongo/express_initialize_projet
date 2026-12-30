# Journal des modifications

Toutes les modifications notables de ce projet sont documentées dans ce fichier.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet
respecte le [versionnage sémantique](https://semver.org/lang/fr/).

## [2.0.0] - 2026-12-30

### Ajouté

- Générateur CLI `create-new-project-express` avec prompts interactifs et options
  (`--yes`, `--template`, `--db`, `--validation`, `--tools`, `--no-install`, `--no-git`).
- Validation du nom de projet, du dossier cible et des options avant toute écriture.
- Socle Express 5 + EJS : configuration d'environnement, logger Pino, sécurité (Helmet,
  CORS, rate limit), pages d'erreur, page d'accueil, route `GET /api/health`.
- CRUD utilisateurs complet (routes API, vues web EJS, repository en mémoire).
- Templates `web` et `api`.
- Features de base de données : `postgres` et `mysql` (migrations, seed, pool `pg`/`mysql2`),
  `mongoose` (MongoDB) et `sequelize` (dialectes `postgres` et `mysql`).
- Features de validation : `zod` et `express-validator`, avec tests dédiés.
- Outils optionnels : `swagger`, `docker`, `multer`, `nodemailer`, `pm2`, `eslint-prettier`.
- Noms de fichiers et identifiants rendus cohérents, hooks d'injection dans les
  templates, `.env` et `.env.example` générés selon les features.
- README du projet généré qui ne décrit que les features réellement choisies, avec une
  arborescence calculée à partir des fichiers écrits.
- Tests automatisés du générateur (`node:test`) couvrant le CLI, le générateur et la
  matrice de features.
- Script de test en matrice `scripts/matrix.js` (`npm run test:matrix`) : génération,
  installation, lint, migration, seed, tests, démarrage du serveur et `GET /api/health`.
- Workflow GitHub Actions `.github/workflows/ci.yml` : tests sur Ubuntu, Windows et macOS
  avec Node.js 22 et 24, et test en matrice sur Ubuntu.
- Documentation du générateur (`docs/guide-developpement.md`), `CHANGELOG.md` et `LICENSE`.

### Corrigé

- Les erreurs de connexion des features de base de données attachent la cause d'origine.
- Le repository actif est sélectionné via un registre injecté par les features
  (suppression de l'assignation inutile signalée par ESLint).
- Les injections d'imports de validation et les requêtes de seed sont formatées selon
  Prettier.
