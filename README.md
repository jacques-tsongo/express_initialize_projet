# create-new-project-express

Générateur npm pour créer rapidement une application **Node.js + Express.js + EJS** avec une architecture MVC simple, prête à l'emploi.

## Objectif

Créer un nouveau projet Express demande souvent de répéter les mêmes étapes : initialiser le serveur, configurer EJS, organiser les routes, préparer les middlewares, ajouter les fichiers statiques, etc.

`create-new-project-express` automatise cette mise en place avec une seule commande, tout en conservant **Express.js natif** et une structure claire inspirée des conventions MVC.

## Prérequis

- Node.js >= 22
- npm

## Utilisation

### Avec npm create

```bash
npm create new-project-express mon-projet
```

### Avec npx

```bash
npx create-new-project-express mon-projet
```

Le CLI pose ensuite quelques questions (type de projet, base de données et dialecte
Sequelize si besoin, validation, outils) puis installe les dépendances avec le gestionnaire
détecté (`npm`, `pnpm` ou `yarn`) et initialise un dépôt Git.

### Mode interactif et options

Sans option `--yes`, le CLI nécessite un terminal interactif. Pour tout définir sans question :

```bash
npm create new-project-express mon-projet --yes --template web --no-install
```

Options disponibles :

| Option | Description |
|---|---|
| `-y`, `--yes` | Utilise les valeurs par défaut sans poser de question |
| `--template <web\|api>` | Type de projet : `web` (EJS) ou `api` (API seule) |
| `--db <x>` | Feature de base de données (`none` pour aucune) |
| `--dialect <postgres\|mysql>` | Dialecte SQL de la feature `sequelize` (défaut : `postgres`) |
| `--validator <x>` | Feature de validation (`none` pour aucune) |
| `--tools <a,b>` | Features d'outils à ajouter, séparées par des virgules |
| `--no-install` | N'installe pas les dépendances |
| `--no-git` | N'initialise pas de dépôt Git |
| `--pm <npm\|pnpm\|yarn>` | Gestionnaire de paquets à utiliser |
| `-h`, `--help` | Affiche l'aide |
| `-v`, `--version` | Affiche la version |

Les listes de bases de données, validateurs et outils proviennent des features disponibles
dans `templates/features/`.

### Puis lancer le projet

```bash
cd mon-projet
npm run dev
```

Si l'installation a été ignorée ou a échoué, relancez `npm install` dans le dossier du projet.
Ouvrez ensuite [http://localhost:3000](http://localhost:3000).

## Ce que le générateur crée

- Un serveur Express 5 fonctionnel (`src/server.js`) avec arrêt propre (`SIGINT`, `SIGTERM`)
- Une application Express préconfigurée (`src/app.js`)
- EJS configuré comme moteur de vues
- Routes séparées : web (`src/routes/web.js`) et API (`src/routes/api.js`)
- Un contrôleur initial (`src/controllers/HomeController.js`)
- Des middlewares 404 et gestion d'erreurs (dont `HttpError` pour les erreurs métier)
- Un CRUD d'utilisateurs en couches (routes → contrôleurs → services → dépôts en mémoire)
- Des vues EJS complètes (sans layouts/partials)
- Fichiers statiques (`public/css`, `public/js`, `public/images`)
- Configuration centralisée et validée dans `src/config/env.js`, via `.env` / `.env.example`
- Sécurité : `helmet` avec CSP pour Google Fonts et les ressources locales, `cors` restreint aux origines de `CORS_ORIGINS`, limitation à 100 requêtes par 15 minutes sur `/api`
- Journaux structurés avec `pino` et `pino-http` (`pino-pretty` en développement)
- Tests du projet généré (`node --test` + `supertest`) dans `test/`
- Un `README.md` qui ne décrit que les features réellement choisies, avec une structure
  du projet générée à partir des fichiers écrits
- Une feature de validation optionnelle : `zod` ou `express-validator`, qui ajoute
  `src/middlewares/userValidation.js` et ses tests unitaires
- Des features de base de données optionnelles : `postgres` (`pg`), `mysql` (`mysql2`),
  `mongoose` (MongoDB) ou `sequelize` (dialecte `postgres` ou `mysql` avec `pg` /
  `mysql2`), avec repository, seed, migrations SQL versionnées (Umzug pour Sequelize) et
  `docker-compose.yml`
- Des features d'outils optionnelles (`--tools`) : `eslint-prettier`, `upload`, `mail`,
  `swagger`, `pm2`, `docker` et `ci`

## Architecture générée

```text
mon-projet/
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── images/
│       ├── nodejs.svg
│       └── express.svg
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── env.js
│   │   └── logger.js
│   ├── routes/
│   │   ├── web.js
│   │   └── api.js
│   ├── controllers/
│   │   ├── HomeController.js
│   │   └── UserController.js
│   ├── services/
│   │   └── UserService.js
│   ├── repositories/
│   │   ├── UserRepository.js
│   │   └── InMemoryUserRepository.js
│   ├── errors/
│   │   └── HttpError.js
│   ├── models/
│   │   └── README.md
│   ├── middlewares/
│   │   ├── notFound.js
│   │   └── errorHandler.js
│   └── views/
│       ├── welcome.ejs
│       ├── home.ejs
│       ├── 404.ejs
│       └── error.ejs
├── test/
│   ├── api.test.js
│   ├── env.test.js
│   ├── users.test.js
│   └── web.test.js
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Le template `api` retire les fichiers web (`public/`, `src/views/`,
`src/routes/web.js`, `src/controllers/HomeController.js`, `test/web.test.js`).

Avec une feature de validation, le projet contient aussi
`src/middlewares/userValidation.js` et `test/userValidation.test.js`.

Avec une feature de base de données, le projet contient aussi `docker-compose.yml` et
`src/config/database.js`. Les fichiers ajoutés dépendent de la feature :

- `postgres` / `mysql` : `src/repositories/SqlUserRepository.js`, `src/db/migrate.js`,
  `src/db/seed.js` ;
- `mongoose` : `src/models/User.js`, `src/repositories/MongooseUserRepository.js`,
  `src/db/seed.js` ;
- `sequelize` : `src/config/dialect.js`, `src/models/User.js`,
  `src/repositories/SequelizeUserRepository.js`, `src/db/migrator.js`,
  `src/db/migrations/0001-create-users.js`, `src/db/migrate.js`, `src/db/seed.js`.

## Routes disponibles (projet généré)

| Méthode | Route | Description |
|---|---|---|
| GET | `/` | Page de présentation Node.js & Express.js |
| GET | `/home` | Page de bienvenue |
| GET | `/api/health` | Vérification API (JSON) |
| GET | `/api/users` | Liste des utilisateurs (filtres `search` et `role`) |
| GET | `/api/users/:id` | Détail d'un utilisateur |
| POST | `/api/users` | Création d'un utilisateur |
| PUT | `/api/users/:id` | Modification d'un utilisateur |
| DELETE | `/api/users/:id` | Suppression d'un utilisateur |

## CRUD users et validation

Le CRUD est réparti en couches : `src/routes/api.js` appelle
`src/controllers/UserController.js`, qui délègue à `src/services/UserService.js`,
lequel passe par `src/repositories/UserRepository.js`. Par défaut, l'implémentation est
en mémoire (`src/repositories/InMemoryUserRepository.js`) ; une feature de base de données
la remplace par `SqlUserRepository`, `MongooseUserRepository` ou
`SequelizeUserRepository`, avec la même interface asynchrone. Les erreurs métier passent
par `src/errors/HttpError.js` et sont formatées par `src/middlewares/errorHandler.js`.

Réponses et codes :

| Cas | Statut | Réponse |
|---|---|---|
| Liste / détail / création / modification | `200`, `201` | `{ success: true, data }` (la liste ajoute `count`) |
| Suppression | `204` | Corps vide |
| Données invalides | `400` | `{ success: false, message, status: 400, errors: [{ field, message }] }` |
| E-mail déjà utilisé | `409` | `{ success: false, message, status: 409 }` |
| Utilisateur introuvable | `404` | `{ success: false, message, status: 404 }` |

Champs acceptés : `name` (2 à 100 caractères), `email` (adresse valide, normalisée en
minuscules), `role` (`user` par défaut, ou `admin`).

La validation peut être renforcée au niveau des routes avec la feature `--validator` :
`zod` ou `express-validator` (mutuellement exclusifs). Le middleware généré
`src/middlewares/userValidation.js` valide le corps et les paramètres de requête, expose
les données normalisées dans `req.validated` et répond `400` avec le détail des champs
invalides. Sans feature, le service conserve sa validation métier.

## Bases de données (features `postgres`, `mysql`, `mongoose` et `sequelize`)

Quatre features de base de données sont disponibles avec `--db` :

| Feature | Dépendances | Conteneur `docker-compose.yml` | Port par défaut |
|---|---|---|---|
| `postgres` | `pg` | `postgres:17-alpine` | `5432` |
| `mysql` | `mysql2` | `mysql:8.4` | `3306` |
| `mongoose` | `mongoose` | `mongo:8` | `27017` |
| `sequelize` | `sequelize`, `umzug`, `pg` ou `mysql2` | `postgres:17-alpine` ou `mysql:8.4` | `5432` / `3306` |

`postgres`, `mysql`, `mongoose` et `sequelize` sont exclusives : une seule feature de
base de données peut être choisie par projet.

Pour `sequelize`, le dialecte SQL est demandé en mode interactif ou choisi avec
`--dialect postgres` / `--dialect mysql` (défaut avec `--yes` : `postgres`). Seul le
pilote correspondant est installé (`pg` pour PostgreSQL, `mysql2` pour MySQL).

Chaque feature fournit :

- une connexion configurée dans `src/config/database.js` ;
- un repository qui implémente la même interface asynchrone que
  `src/repositories/InMemoryUserRepository.js` (`SqlUserRepository` avec requêtes
  paramétrées, `MongooseUserRepository` ou `SequelizeUserRepository`) ;
- un script `npm run db:seed` (insère deux utilisateurs de démonstration, relançable sans
  doublon) ; les features SQL et Sequelize ajoutent aussi `npm run db:migrate` ;
- les variables d'environnement dans `.env.example` (valeurs de développement alignées sur
  `docker-compose.yml`) ;
- un `docker-compose.yml` pour lancer la base localement.

Les identifiants des utilisateurs sont des UUID (`randomUUID` ou `DataTypes.UUID`) et les
champs internes ne sont pas exposés par l'API. Les migrations Sequelize sont versionnées
avec Umzug dans `src/db/migrations/` ; aucun `sync({ alter: true })` n'est utilisé.

La connexion à la base est attendue **avant** `app.listen` : si elle échoue, le serveur
affiche un message clair et se termine avec le code de sortie `1`.

Mise en route avec Docker :

```bash
# PostgreSQL, MySQL ou Sequelize (dialecte SQL)
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev

# MongoDB (Mongoose) : pas de migration à lancer
docker compose up -d
npm run db:seed
npm run dev
```

Variables ajoutées par les features de base de données :

| Variable | Description | Valeur par défaut |
|---|---|---|
| `MONGODB_URI` | URI de connexion MongoDB (`mongoose` uniquement) | `mongodb://app:app@localhost:27017/express_app?authSource=admin` |
| `DB_HOST` | Hôte de la base SQL (`postgres`, `mysql`, `sequelize`) | `localhost` |
| `DB_PORT` | Port de la base SQL | `5432` / `3306` (celui du dialecte) |
| `DB_USER` | Utilisateur SQL | `app` |
| `DB_PASSWORD` | Mot de passe SQL (développement uniquement) | `app` |
| `DB_NAME` | Nom de la base SQL | `express_app` |

Un `DB_PORT` invalide produit un message de configuration explicite.

## Outils optionnels (features `eslint-prettier`, `upload`, `mail`, `swagger`, `pm2`, `docker` et `ci`)

Les features d'outils se sélectionnent avec `--tools` (plusieurs identifiants séparés par
des virgules, ou en mode interactif) :

| Feature | Ce qu'elle ajoute |
|---|---|
| `eslint-prettier` | ESLint 10 en flat config (`eslint.config.js`), Prettier (`.prettierrc.json`, `.prettierignore`) et les scripts `lint`, `lint:fix`, `format`, `format:check` |
| `upload` | Multer 2 et la route `POST /api/upload` (champ `file`, stockage mémoire, limite de 5 Mo, filtre de types activé : `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `application/pdf`) avec erreurs JSON `400` (type refusé ou fichier absent) et `413` (fichier trop volumineux) |
| `mail` | Nodemailer, le service `src/services/mailService.js` (`createMailService`, `getMailConfig`) et l'exemple `POST /api/mail/example`, testable sans serveur SMTP réel grâce à l'injection d'un transport |
| `swagger` | Swagger UI Express, l'interface `/api-docs`, les documents OpenAPI `/api-docs/json`, `/api-docs/swagger.json` et `/api-docs.json`, générés dynamiquement depuis les routes `/api` réellement montées (y compris `upload` et `mail`) |
| `pm2` | `ecosystem.config.cjs` cohérent avec `.env` (`name`, `cwd`, `script: src/server.js`, variables `PORT`, `NODE_ENV` et `.env`) et les scripts `pm2:start`, `pm2:stop`, `pm2:delete` |
| `docker` | Un `Dockerfile` multi-étapes logique `node:22-alpine` avec utilisateur non-root `USER node`, `npm ci --omit=dev`, `EXPOSE 3000` et `CMD ["node", "src/server.js"]`, plus un `.dockerignore` excluant `node_modules/`, `.git/`, `.env` et les journaux |
| `ci` | Un workflow GitHub Actions `.github/workflows/ci.yml` sous Node.js 22 : `npm ci`, lint si `eslint.config.js` est présent (`npm run lint`) et `npm test` |

Chaque feature d'outil fournit son propre fichier de test dans `test/` du projet généré
(`upload.test.js`, `mail.test.js`, `swagger.test.js`, `pm2.test.js`, `docker.test.js`,
`ci.test.js`).

Variables ajoutées par la feature `mail` :

| Variable | Description | Valeur par défaut |
|---|---|---|
| `SMTP_HOST` | Hôte du serveur SMTP | `localhost` |
| `SMTP_PORT` | Port SMTP | `1025` |
| `SMTP_SECURE` | Connexion TLS (`true` ou `false`) | `false` |
| `SMTP_USER` | Utilisateur SMTP (optionnel) | vide |
| `SMTP_PASSWORD` | Mot de passe SMTP (optionnel) | vide |
| `MAIL_FROM` | Expéditeur par défaut | `no-reply@example.com` |

Pour tester l'envoi d'e-mails sans serveur SMTP, injectez un transport factice ou
`jsonTransport` dans `createMailService({ transport })` (comme dans `test/mail.test.js`).

## Configuration du projet généré

| Variable | Description | Valeur par défaut |
|---|---|---|
| `APP_NAME` | Nom affiché de l'application | `My Express Application` |
| `NODE_ENV` | `development`, `test` ou `production` | `development` |
| `PORT` | Port d'écoute (entier entre 1 et 65535) | `3000` |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules, avec `http://` ou `https://` | `http://localhost:3000` |

Une variable invalide empêche le démarrage avec un message clair.

## Technologies utilisées

- [Node.js](https://nodejs.org/) (ES Modules, `node --watch`, `node --test`)
- [Express 5](https://expressjs.com/)
- [EJS](https://ejs.co/)
- [dotenv](https://github.com/motdotla/dotenv)
- [helmet](https://helmetjs.github.io/)
- [cors](https://github.com/expressjs/cors)
- [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit)
- [pino](https://getpino.io/) et [pino-http](https://github.com/pinojs/pino-http) (avec [pino-pretty](https://github.com/pinojs/pino-pretty) en développement)
- [supertest](https://github.com/ladjs/supertest) (tests)
- [Zod](https://zod.dev/) ou [express-validator](https://express-validator.github.io/) (feature de validation optionnelle)
- [pg](https://node-postgres.com/) ou [mysql2](https://github.com/sidorares/node-mysql2) (features de base de données SQL optionnelles)
- [Mongoose](https://mongoosejs.com/) (feature MongoDB optionnelle)
- [Sequelize](https://sequelize.org/) et [Umzug](https://github.com/sequelize/umzug) (feature ORM SQL optionnelle)
- [ESLint](https://eslint.org/) et [Prettier](https://prettier.io/) (feature `eslint-prettier` optionnelle)
- [Multer](https://github.com/expressjs/multer) (feature `upload` optionnelle)
- [Nodemailer](https://nodemailer.com/) (feature `mail` optionnelle)
- [Swagger UI Express](https://github.com/scottie1984/swagger-ui-express) (feature `swagger` optionnelle)
- [PM2](https://pm2.keymetrics.io/) (feature `pm2` optionnelle), Docker (feature `docker` optionnelle) et GitHub Actions (feature `ci` optionnelle)
- CSS vanilla

Aucune base de données n'est imposée.

## Développement du générateur (ce dépôt)

```bash
# Lancer les tests
npm test

# Lancer le test en matrice (génération, installation, lint, tests, serveur)
npm run test:matrix

# Lister les scénarios de la matrice
node scripts/matrix.js --list

# Vérifier le contenu du package npm
npm pack --dry-run
```

Le test en matrice (`scripts/matrix.js`) couvre le socle web et api, chaque base de
données (`postgres`, `mysql`, `mongoose`, `sequelize` avec ses dialectes `postgres` et
`mysql`), chaque validateur (`zod`, `express-validator`) et tous les outils (`--tools`).
Pour chaque scénario, il génère le projet via le CLI, installe les dépendances, lance le
lint et `format:check` si `eslint-prettier` est choisi, applique migration et seed si
nécessaire, lance les tests, démarre le serveur puis appelle `GET /api/health`.

Les scénarios dont la base de données est injoignable sont signalés comme ignorés
(génération, installation et lint restent vérifiés). La connexion peut être adaptée avec
`MATRIX_DB_*`, `MATRIX_POSTGRES_*`, `MATRIX_MYSQL_*`, `MATRIX_SEQUELIZE_POSTGRES_*`,
`MATRIX_SEQUELIZE_MYSQL_*` et `MATRIX_MONGODB_URI`. Options : `--only <a,b>`, `--list`,
`--keep`.

Le workflow GitHub Actions `.github/workflows/ci.yml` lance `npm test` sur Ubuntu, Windows
et macOS avec Node.js 22 et 24, ainsi que `npm run test:matrix` sur Ubuntu avec Node.js 22.

## Structure du dépôt générateur

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml        # CI du générateur (3 OS, Node.js 22 et 24)
├── bin/
│   └── index.js          # Point d'entrée CLI
├── src/
│   ├── cli.js            # Analyse des arguments et orchestration
│   ├── generator.js      # Copie du template et génération
│   └── validator.js      # Validation du nom et du dossier cible
├── scripts/
│   └── matrix.js         # Test en matrice des combinaisons de features
├── templates/
│   ├── base/             # Socle du projet généré
│   └── features/         # Features optionnelles (base de données, validation, outils)
├── tests/                # Tests automatisés (node:test)
├── docs/
├── CHANGELOG.md
├── LICENSE
├── package.json
└── README.md
```

## Licence

MIT (voir [LICENSE](LICENSE)).
