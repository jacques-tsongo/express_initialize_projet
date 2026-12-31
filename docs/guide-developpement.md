# Guide de développement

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

<<<<<<< HEAD
Le projet généré contient ses propres tests (`test/env.test.js`, `test/api.test.js`,
`test/users.test.js` et `test/web.test.js` pour le template web). Avec une feature de
validation, il ajoute `test/userValidation.test.js`. Avec les features d'outils, il ajoute
`test/upload.test.js`, `test/mail.test.js`, `test/swagger.test.js`, `test/pm2.test.js`,
`test/docker.test.js` et `test/ci.test.js` selon les outils choisis.
=======
Le package est nommé `create-new-project-express`. Une fois publié, les commandes
utilisateur sont `npm create new-project-express <nom-du-projet>` et
`npx create-new-project-express <nom-du-projet>`.
>>>>>>> origin/main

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
- le README généré : absence des sections et fichiers des features non choisies, structure
  conforme aux fichiers écrits, formatage Prettier avec `eslint-prettier` ;
- le fonctionnement des routes du projet généré (après installation des dépendances) ;
- les tests du projet généré (`test/env.test.js`, `test/api.test.js`,
  `test/users.test.js`, `test/web.test.js`, et `test/userValidation.test.js` avec une
  feature de validation) ;
- la présence du template dans le package (`npm pack --dry-run`).

## Test en matrice

```bash
npm run test:matrix
node scripts/matrix.js --list
node scripts/matrix.js --only web-socle,web-postgres-zod-outils
```

Le script `scripts/matrix.js` génère chaque scénario avec le CLI, installe les
dépendances, lance `npm run lint` et `npm run format:check` si `eslint-prettier` est
présent, applique `db:migrate` et `db:seed` si le scénario a une base de données, lance
`npm test`, démarre `src/server.js` sur un port libre et vérifie `GET /api/health`.

Scénarios couverts : socle `web` et `api`, `postgres` + `zod` + tous les outils,
`mysql` + `express-validator` + tous les outils, `mongoose` + `zod`, `sequelize`
(dialectes `postgres` et `mysql`) avec les validateurs.

Les bases sont détectées par une sonde TCP (valeurs par défaut : `localhost`, ports
`5432`, `3306` et `27017`). Si la base est injoignable, le scénario est marqué ignoré
après génération, installation et lint. Surcharges disponibles : `MATRIX_DB_HOST`,
`MATRIX_DB_PORT`, `MATRIX_DB_USER`, `MATRIX_DB_PASSWORD`, `MATRIX_DB_NAME`, préfixes
spécifiques `MATRIX_POSTGRES_*`, `MATRIX_MYSQL_*`, `MATRIX_SEQUELIZE_POSTGRES_*`,
`MATRIX_SEQUELIZE_MYSQL_*`, et `MATRIX_MONGODB_URI` (ou `MATRIX_MONGOOSE_URI`).

Le script affiche un rapport final (réussis, échecs, ignorés) et renvoie le code `1` dès
qu'un scénario échoue. Le dossier temporaire est supprimé, sauf avec `--keep`.

## Intégration continue du générateur

Le workflow `.github/workflows/ci.yml` exécute :

- `npm ci` puis `npm test` sur Ubuntu, Windows et macOS avec Node.js 22 et 24 ;
- `npm ci` puis `npm run test:matrix` sur Ubuntu avec Node.js 22 (sans serveur de base de
  données, les scénarios correspondants restent vérifiés jusqu'au lint puis sont ignorés).

## README du projet généré

`templates/base/README.md` contient des blocs conditionnels supprimés par le générateur
quand la feature ou le template n'est pas choisi :

```markdown
<!-- @feature:swagger -->
...contenu conservé si la feature swagger est sélectionnée...
<!-- /@feature:swagger -->
<!-- @not-feature:postgres,mysql,mongoose,sequelize -->
...contenu conservé si aucune de ces features n'est sélectionnée...
<!-- /@not-feature:postgres,mysql,mongoose,sequelize -->
<!-- @template:web -->
...contenu conservé pour le template web uniquement...
<!-- /@template:web -->
```

Plusieurs identifiants séparés par des virgules fonctionnent avec « au moins un » pour
`@feature` et « aucun » pour `@not-feature`. La ligne `<!-- @structure -->` est remplacée
par l'arborescence réelle des fichiers générés.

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
npm pack
```

Pour valider l'archive réellement publiée, installez le fichier `.tgz` dans un dossier
vide, générez un projet avec le CLI du package installé, puis lancez installation, lint,
tests, démarrage du serveur et `GET /api/health` :

```bash
mkdir test-package && cd test-package
npm init -y
npm install ../create-new-project-express-2.0.0.tgz
npx create-new-project-express mon-projet --yes --no-git
cd mon-projet
npm run lint
npm test
npm run dev
```

## Publication (plus tard)

La publication npm n'est pas effectuée dans ce travail. Quand elle sera souhaitée :
1. vérifier la version dans `package.json` et que `create-new-project-express` est disponible ;
2. exécuter `npm test` ;
3. exécuter `npm pack --dry-run` ;
4. se connecter avec `npm login`, puis publier avec `npm publish`.
