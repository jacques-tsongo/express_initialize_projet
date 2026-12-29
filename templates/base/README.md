# Mon projet Express

Application générée avec `create-new-project-express`.

## Démarrage

```bash
npm install
npm run dev
```

Le serveur démarre par défaut sur `http://localhost:3000` (configurable via `.env`).

## Scripts

- `npm run dev` : démarre le serveur en développement avec le mode `--watch` de Node.js.
- `npm start` : démarre le serveur (utilisez `NODE_ENV=production` en production).
- `npm test` : lance les tests (`node --test` + supertest).
- `npm run lint` / `npm run lint:fix` / `npm run format` / `npm run format:check` :
  lint et formatage avec la feature `eslint-prettier`.
- `npm run pm2:start` / `npm run pm2:stop` / `npm run pm2:delete` : gestion du processus
  avec la feature `pm2`.

## Configuration

Toutes les variables d'environnement sont lues et validées dans `src/config/env.js`.
Une valeur invalide empêche le démarrage avec un message explicite.

| Variable       | Description                                                                  | Valeur par défaut        |
| -------------- | ---------------------------------------------------------------------------- | ------------------------ |
| `APP_NAME`     | Nom affiché de l'application                                                 | `My Express Application` |
| `NODE_ENV`     | `development`, `test` ou `production`                                        | `development`            |
| `PORT`         | Port d'écoute (entier entre 1 et 65535)                                      | `3000`                   |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules, avec `http://` ou `https://` | `http://localhost:3000`  |

Exemple de `.env` :

```dotenv
APP_NAME=My Express Application
NODE_ENV=development
PORT=3000
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

## Sécurité et journaux

- `helmet` : en-têtes de sécurité, avec une CSP qui autorise les styles et polices Google Fonts ainsi que les ressources locales (`/css/style.css`, `/js/app.js`).
- `cors` : seules les origines listées dans `CORS_ORIGINS` sont autorisées.
- `express-rate-limit` : limite les requêtes sur `/api` (100 requêtes par 15 minutes).
- `pino` et `pino-http` : journaux structurés (JSON en production, `pino-pretty` en développement).
- Arrêt propre du serveur sur `SIGINT` et `SIGTERM`.

## Structure du projet

```text
.
├── public/
│   ├── css/
│   ├── js/
│   └── images/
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
└── package.json
```

Le template `api` ne contient pas `public/`, `src/views/`, `src/routes/web.js`,
`src/controllers/HomeController.js` ni `test/web.test.js`.

Avec une feature de validation (`zod` ou `express-validator`), le projet contient aussi
`src/middlewares/userValidation.js` et `test/userValidation.test.js`.

Avec une feature de base de données, le projet contient aussi `docker-compose.yml` et
`src/config/database.js` :

- `postgres` / `mysql` : `src/repositories/SqlUserRepository.js`, `src/db/migrate.js`,
  `src/db/seed.js` ;
- `mongoose` : `src/models/User.js`, `src/repositories/MongooseUserRepository.js`,
  `src/db/seed.js` ;
- `sequelize` : `src/config/dialect.js`, `src/models/User.js`,
  `src/repositories/SequelizeUserRepository.js`, `src/db/migrator.js`,
  `src/db/migrations/0001-create-users.js`, `src/db/migrate.js`, `src/db/seed.js`.

Avec les features d'outils (`--tools`), le projet contient aussi :

- `eslint-prettier` : `eslint.config.js` (flat config), `.prettierrc.json`,
  `.prettierignore` ;
- `upload` : `src/routes/upload.js`, `test/upload.test.js` ;
- `mail` : `src/services/mailService.js`, `src/routes/mail.js`, `test/mail.test.js` ;
- `swagger` : `src/docs/swagger.js`, `src/routes/docs.js`, `test/swagger.test.js` ;
- `pm2` : `ecosystem.config.cjs`, `test/pm2.test.js` ;
- `docker` : `Dockerfile` (`USER node` non-root), `.dockerignore`, `test/docker.test.js` ;
- `ci` : `.github/workflows/ci.yml`, `test/ci.test.js`.

## Routes disponibles

- `GET /` : page de présentation Node.js / Express.js.
- `GET /home` : page d'accueil de l'application.
- `GET /api/health` : endpoint de vérification (JSON).
- `GET /api/users` : liste des utilisateurs (filtres `search` et `role`).
- `GET /api/users/:id` : détail d'un utilisateur.
- `POST /api/users` : création d'un utilisateur.
- `PUT /api/users/:id` : modification d'un utilisateur.
- `DELETE /api/users/:id` : suppression d'un utilisateur.
- `POST /api/upload` (feature `upload`) : upload d'un fichier (champ `file`, 5 Mo maximum,
  types `image/jpeg`, `image/png`, `image/webp`, `image/gif` et `application/pdf`) ;
  erreurs JSON `400` ou `413`.
- `POST /api/mail/example` (feature `mail`) : exemple d'envoi d'e-mail via le service
  Nodemailer (champs `to`, `subject`, `text`, `html` optionnel).
- `GET /api-docs` (feature `swagger`) : interface Swagger UI ; le document OpenAPI est
  disponible sur `GET /api-docs/json`, `GET /api-docs/swagger.json` et
  `GET /api-docs.json`.

## CRUD users

Par défaut, les utilisateurs sont stockés en mémoire par
`src/repositories/InMemoryUserRepository.js` (exposé via
`src/repositories/UserRepository.js`). Une feature de base de données remplace cette
implémentation par `SqlUserRepository`, `MongooseUserRepository` ou
`SequelizeUserRepository`, avec la même interface asynchrone. Le flux est : route
(`src/routes/api.js`) → contrôleur (`src/controllers/UserController.js`) → service
(`src/services/UserService.js`) → dépôt. Les erreurs métier utilisent
`src/errors/HttpError.js` et sont formatées par `src/middlewares/errorHandler.js`.

Champs : `name` (2 à 100 caractères), `email` (valide, normalisé en minuscules),
`role` (`user` par défaut, ou `admin`).

| Cas                                      | Statut                                      |
| ---------------------------------------- | ------------------------------------------- |
| Liste / détail / création / modification | `200`, `201` avec `{ success: true, data }` |
| Suppression                              | `204` sans contenu                          |
| Données invalides                        | `400` avec `errors: [{ field, message }]`   |
| E-mail déjà utilisé                      | `409`                                       |
| Utilisateur introuvable                  | `404`                                       |

Si une feature de validation a été choisie, `src/middlewares/userValidation.js` valide
les entrées au niveau des routes, place les données normalisées dans `req.validated` et
répond `400` en cas d'erreur. Sinon, `UserService` applique sa propre validation métier.

## Base de données (optionnel)

Si le projet a été généré avec une feature de base de données (`--db postgres`, `mysql`,
`mongoose` ou `sequelize`), les utilisateurs sont stockés en base via le repository
correspondant et la connexion est configurée dans `src/config/database.js`.

La connexion est attendue avant `app.listen` : si la base est indisponible, le serveur
affiche un message explicite et s'arrête avec le code de sortie `1`.

```bash
# PostgreSQL, MySQL ou Sequelize
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev

# MongoDB (Mongoose) : pas de migration à lancer
docker compose up -d
npm run db:seed
npm run dev
```

- Avec Sequelize, le dialecte (`postgres` ou `mysql`) et le pilote (`pg` ou `mysql2`)
  sont choisis à la génération ; les migrations versionnées sont gérées par Umzug dans
  `src/db/migrations/`.
- `npm run db:migrate` (features SQL et Sequelize) crée la table `users` ; la commande
  peut être relancée sans erreur.
- `npm run db:seed` insère deux utilisateurs de démonstration sans créer de doublon s'il
  est relancé.
- Les identifiants sont des UUID et les champs internes ne sont pas exposés par l'API.
- Avec une base SQL ou Sequelize, lancez la base et les migrations avant `npm test`.

Variables ajoutées dans `.env.example` :

| Variable      | Description                                 | Valeur par défaut                                                |
| ------------- | ------------------------------------------- | ---------------------------------------------------------------- |
| `MONGODB_URI` | URI MongoDB (`mongoose` uniquement)         | `mongodb://app:app@localhost:27017/express_app?authSource=admin` |
| `DB_HOST`     | Hôte de la base SQL                         | `localhost`                                                      |
| `DB_PORT`     | Port de la base SQL                         | `5432` / `3306` (celui du dialecte)                              |
| `DB_USER`     | Utilisateur SQL                             | `app`                                                            |
| `DB_PASSWORD` | Mot de passe SQL (développement uniquement) | `app`                                                            |
| `DB_NAME`     | Nom de la base SQL                          | `express_app`                                                    |

## Outils optionnels

Si le projet a été généré avec `--tools`, les outils suivants peuvent être présents :

- `eslint-prettier` : `npm run lint` vérifie le code avec ESLint (flat config) et
  `npm run format:check` vérifie le formatage Prettier ;
- `upload` : route `POST /api/upload` avec Multer (stockage mémoire, limite de 5 Mo,
  filtre de types activé) et erreurs JSON `400` (type refusé ou fichier absent) ou `413`
  (fichier trop volumineux) ;
- `mail` : service `src/services/mailService.js` et route `POST /api/mail/example` ; les
  tests utilisent un transport injecté, sans serveur SMTP réel ;
- `swagger` : `/api-docs` documente exactement les routes `/api` montées dans
  l'application, y compris celles ajoutées par `upload` et `mail` ;
- `pm2` : `ecosystem.config.cjs` lit `.env` et lance `src/server.js` ; utilisez
  `npm run pm2:start`, `npm run pm2:stop` et `npm run pm2:delete` ;
- `docker` : `Dockerfile` (image `node:22-alpine`, utilisateur non-root `node`) et
  `.dockerignore` ; le fichier `.env` n'est pas copié dans l'image, passez les variables
  à l'exécution (`docker run --env-file .env ...`) ;
- `ci` : `.github/workflows/ci.yml` exécute `npm ci`, `npm run lint` (si ESLint est
  configuré) et `npm test` sous Node.js 22.

Variables ajoutées par la feature `mail` :

| Variable        | Description                    | Valeur par défaut      |
| --------------- | ------------------------------ | ---------------------- |
| `SMTP_HOST`     | Hôte du serveur SMTP           | `localhost`            |
| `SMTP_PORT`     | Port SMTP                      | `1025`                 |
| `SMTP_SECURE`   | Connexion TLS (`true`/`false`) | `false`                |
| `SMTP_USER`     | Utilisateur SMTP (optionnel)   | vide                   |
| `SMTP_PASSWORD` | Mot de passe SMTP (optionnel)  | vide                   |
| `MAIL_FROM`     | Expéditeur par défaut          | `no-reply@example.com` |

## Personnalisation

- Ajoutez des routes web dans `src/routes/web.js`.
- Ajoutez des routes API dans `src/routes/api.js`.
- Créez des contrôleurs dans `src/controllers/`.
- Créez des vues EJS dans `src/views/`.
- Ajoutez vos modèles dans `src/models/` (voir `src/models/README.md`).

La configuration Express se trouve dans `src/app.js`, la configuration d'environnement
dans `src/config/env.js` et le démarrage du serveur dans `src/server.js`.
