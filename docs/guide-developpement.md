# Guide de développement (générateur)

## Prérequis

- Node.js >= 22
- npm

## Tester en local

```bash
# Afficher l'aide
node bin/index.js --help

# Générer un projet de test sans question ni installation
node bin/index.js mon-projet-test --yes --no-install --no-git

# Puis dans le projet généré
cd mon-projet-test
npm install
npm test
npm run dev
```

Le projet généré contient ses propres tests (`test/env.test.js`, `test/api.test.js`,
`test/users.test.js` et `test/web.test.js` pour le template web). Avec une feature de
validation, il ajoute `test/userValidation.test.js`. Avec les features d'outils, il ajoute
`test/upload.test.js`, `test/mail.test.js`, `test/swagger.test.js`, `test/pm2.test.js`,
`test/docker.test.js` et `test/ci.test.js` selon les outils choisis.

## Tests automatisés

```bash
npm test
```

Les tests couvrent :
- la validation du nom de projet ;
- la génération du projet et des fichiers attendus ;
- la composition modulaire du socle et des features ;
- les options du CLI, le mode non interactif, le choix du dialecte Sequelize
  (`--dialect`) et la détection du gestionnaire de paquets ;
- la protection contre l'écrasement d'un dossier existant ;
- la validation de la configuration du projet généré (`src/config/env.js`) ;
- les en-têtes de sécurité (helmet/CSP), CORS, la limitation de requêtes sur `/api`
  et les journaux `pino` ;
- l'arrêt propre du serveur sur `SIGINT` et `SIGTERM` ;
- le CRUD users en couches, y compris les cas d'erreur `400`, `404` et `409` ;
- les features de validation `zod` et `express-validator` sur toutes les routes users,
  cas d'erreur compris, ainsi que leurs tests unitaires ;
- les features de bases de données `postgres` et `mysql` : dépendances, scripts
  `db:migrate` et `db:seed`, variables `DB_*`, `docker-compose.yml`, parité d'interface
  des repositories, conflits entre features et échec de connexion clair avant
  `app.listen` (code de sortie `1`) ;
- les features `mongoose` et `sequelize` : modèle `User` avec UUID sans identifiant
  interne exposé, repositories, seed relançable, migrations versionnées Umzug pour
  Sequelize (sans `sync({ alter: true })`), choix du dialecte et du pilote (`pg` ou
  `mysql2`), conflits entre features et échec de connexion clair ;
- les features d'outils : configuration ESLint/Prettier et lint effectif du projet
  généré, route `POST /api/upload` Multer (limite de taille, filtre de types, erreurs
  JSON `400` et `413`), service Nodemailer et exemple d'envoi testable sans serveur SMTP,
  Swagger UI `/api-docs` documentant exactement les routes `/api` existantes (y compris
  `upload` et `mail`), `ecosystem.config.cjs` PM2 cohérent avec `.env`, `Dockerfile`
  non-root et `.dockerignore`, workflow GitHub Actions lançant lint et tests ;
- le fonctionnement des routes du projet généré (après installation des dépendances) ;
- les tests du projet généré (`test/env.test.js`, `test/api.test.js`,
  `test/users.test.js`, `test/web.test.js`, et `test/userValidation.test.js` avec une
  feature de validation) ;
- la présence du template dans le package (`npm pack --dry-run`).

## Validation d'un projet avec base de données

```bash
# PostgreSQL, MySQL ou Sequelize (dialecte postgres ou mysql)
node bin/index.js mon-projet-sql --yes --no-install --no-git --db postgres
node bin/index.js mon-projet-sequelize --yes --no-install --no-git --db sequelize --dialect mysql

# MongoDB
node bin/index.js mon-projet-mongo --yes --no-install --no-git --db mongoose
```

Puis, dans le projet généré :

```bash
docker compose up -d
npm install
npm run db:migrate   # sauf avec mongoose (pas de migration)
npm run db:seed
npm test
npm run dev
```

Refaire `npm run db:migrate` et `npm run db:seed` puis vérifier qu'il n'y a aucun doublon,
et tester le CRUD complet (`GET/POST/PUT/DELETE /api/users`). Sans Docker, utilisez une
base PostgreSQL, MySQL/MariaDB ou MongoDB locale et adaptez `DB_*` ou `MONGODB_URI` dans
`.env`.

## Validation d'un projet avec les outils

```bash
node bin/index.js mon-projet-outils --yes --no-install --no-git \
  --tools eslint-prettier,upload,mail,swagger,pm2,docker,ci
```

Puis, dans le projet généré :

```bash
npm install
npm run lint
npm run format:check
npm test
npm run dev
```

Vérifiez ensuite `GET /api/health`, `GET /api-docs` (et `/api-docs/json`), ainsi que les
routes `POST /api/upload` et `POST /api/mail/example` (les tests utilisent un transport
mail injecté, sans serveur SMTP). Les parties `docker` et `ci` se vérifient statiquement
si Docker n'est pas disponible localement ; `pm2` peut être lancé avec
`npm run pm2:start` puis arrêté avec `npm run pm2:delete`.

## Vérification du package

```bash
npm pack --dry-run
```

## Publication (plus tard)

La publication npm n'est pas effectuée dans ce travail. Quand elle sera souhaitée :
1. vérifier la version dans `package.json` ;
2. exécuter `npm test` ;
3. exécuter `npm pack --dry-run` ;
4. puis `npm publish` (avec les accès appropriés).
