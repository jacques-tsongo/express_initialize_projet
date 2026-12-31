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
<!-- @feature:eslint-prettier -->
- `npm run lint` / `npm run lint:fix` : vérifie ou corrige le code avec ESLint (flat config).
- `npm run format` / `npm run format:check` : formate ou vérifie le formatage avec Prettier.
<!-- /@feature:eslint-prettier -->
<!-- @feature:pm2 -->
- `npm run pm2:start` / `npm run pm2:stop` / `npm run pm2:delete` : gestion du processus
  avec PM2.
<!-- /@feature:pm2 -->
<!-- @feature:postgres,mysql,sequelize -->
- `npm run db:migrate` : crée la table `users` (relançable sans erreur).
<!-- /@feature:postgres,mysql,sequelize -->
<!-- @feature:postgres,mysql,mongoose,sequelize -->
- `npm run db:seed` : insère deux utilisateurs de démonstration (sans doublon).
<!-- /@feature:postgres,mysql,mongoose,sequelize -->

## Configuration

Toutes les variables d'environnement sont lues et validées dans `src/config/env.js`.
Une valeur invalide empêche le démarrage avec un message explicite.

| Variable       | Description                                                                  | Valeur par défaut        |
| -------------- | ---------------------------------------------------------------------------- | ------------------------ |
| `APP_NAME`     | Nom affiché de l'application                                                 | `My Express Application` |
| `NODE_ENV`     | `development`, `test` ou `production`                                        | `development`            |
| `PORT`         | Port d'écoute (entier entre 1 et 65535)                                      | `3000`                   |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules, avec `http://` ou `https://` | `http://localhost:3000`  |

Exemple de `.env` minimal :

```dotenv
APP_NAME=My Express Application
NODE_ENV=development
PORT=3000
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Le fichier `.env.example` du projet contient toutes les variables, y compris celles des
features choisies à la génération.
<!-- @feature:mail -->

Variables ajoutées par la feature `mail` :

| Variable        | Description                    | Valeur par défaut      |
| --------------- | ------------------------------ | ---------------------- |
| `SMTP_HOST`     | Hôte du serveur SMTP           | `localhost`            |
| `SMTP_PORT`     | Port SMTP                      | `1025`                 |
| `SMTP_SECURE`   | Connexion TLS (`true`/`false`) | `false`                |
| `SMTP_USER`     | Utilisateur SMTP (optionnel)   | vide                   |
| `SMTP_PASSWORD` | Mot de passe SMTP (optionnel)  | vide                   |
| `MAIL_FROM`     | Expéditeur par défaut          | `no-reply@example.com` |
<!-- /@feature:mail -->
<!-- @feature:postgres,mysql,sequelize -->

Variables ajoutées pour la base de données SQL :

| Variable      | Description                                 | Valeur par défaut                   |
| ------------- | ------------------------------------------- | ----------------------------------- |
| `DB_HOST`     | Hôte de la base SQL                         | `localhost`                         |
| `DB_PORT`     | Port de la base SQL                         | `5432` / `3306` (celui du dialecte) |
| `DB_USER`     | Utilisateur SQL                             | `app`                               |
| `DB_PASSWORD` | Mot de passe SQL (développement uniquement) | `app`                               |
| `DB_NAME`     | Nom de la base SQL                          | `express_app`                       |
<!-- /@feature:postgres,mysql,sequelize -->
<!-- @feature:mongoose -->

Variable ajoutée par la feature `mongoose` :

| Variable      | Description | Valeur par défaut                                                |
| ------------- | ----------- | ---------------------------------------------------------------- |
| `MONGODB_URI` | URI MongoDB | `mongodb://app:app@localhost:27017/express_app?authSource=admin` |
<!-- /@feature:mongoose -->

## Sécurité et journaux

- `helmet` : en-têtes de sécurité, avec une CSP qui autorise les styles et polices Google Fonts ainsi que les ressources locales (`/css/style.css`, `/js/app.js`).
- `cors` : seules les origines listées dans `CORS_ORIGINS` sont autorisées.
- `express-rate-limit` : limite les requêtes sur `/api` (100 requêtes par 15 minutes).
- `pino` et `pino-http` : journaux structurés (JSON en production, `pino-pretty` en développement).
- Arrêt propre du serveur sur `SIGINT` et `SIGTERM`.

## Structure du projet

```text
<!-- @structure -->
```

## Routes disponibles

<!-- @template:web -->
- `GET /` : page de présentation Node.js / Express.js.
- `GET /home` : page d'accueil de l'application.
<!-- /@template:web -->
- `GET /api/health` : endpoint de vérification (JSON).
- `GET /api/users` : liste des utilisateurs (filtres `search` et `role`).
- `GET /api/users/:id` : détail d'un utilisateur.
- `POST /api/users` : création d'un utilisateur.
- `PUT /api/users/:id` : modification d'un utilisateur.
- `DELETE /api/users/:id` : suppression d'un utilisateur.
<!-- @feature:upload -->
- `POST /api/upload` : upload d'un fichier (champ `file`, 5 Mo maximum, types
  `image/jpeg`, `image/png`, `image/webp`, `image/gif` et `application/pdf`) ;
  erreurs JSON `400` ou `413`.
<!-- /@feature:upload -->
<!-- @feature:mail -->
- `POST /api/mail/example` : exemple d'envoi d'e-mail via le service Nodemailer
  (champs `to`, `subject`, `text`, `html` optionnel).
<!-- /@feature:mail -->
<!-- @feature:swagger -->
- `GET /api-docs` : interface Swagger UI ; le document OpenAPI est disponible sur
  `GET /api-docs/json`, `GET /api-docs/swagger.json` et `GET /api-docs.json`.
<!-- /@feature:swagger -->

## CRUD users

<!-- @not-feature:postgres,mysql,mongoose,sequelize -->
Par défaut, les utilisateurs sont stockés en mémoire par
`src/repositories/InMemoryUserRepository.js` (exposé via
`src/repositories/UserRepository.js`). Le flux est : route (`src/routes/api.js`) →
contrôleur (`src/controllers/UserController.js`) → service
(`src/services/UserService.js`) → dépôt. Les erreurs métier utilisent
`src/errors/HttpError.js` et sont formatées par `src/middlewares/errorHandler.js`.
<!-- /@not-feature:postgres,mysql,mongoose,sequelize -->
<!-- @feature:postgres,mysql,mongoose,sequelize -->
Les utilisateurs sont stockés en base par le repository de la feature choisie. Le flux
est : route (`src/routes/api.js`) → contrôleur (`src/controllers/UserController.js`) →
service (`src/services/UserService.js`) → dépôt. Les erreurs métier utilisent
`src/errors/HttpError.js` et sont formatées par `src/middlewares/errorHandler.js`.
<!-- /@feature:postgres,mysql,mongoose,sequelize -->

Champs : `name` (2 à 100 caractères), `email` (valide, normalisé en minuscules),
`role` (`user` par défaut, ou `admin`).

| Cas                                      | Statut                                      |
| ---------------------------------------- | ------------------------------------------- |
| Liste / détail / création / modification | `200`, `201` avec `{ success: true, data }` |
| Suppression                              | `204` sans contenu                          |
| Données invalides                        | `400` avec `errors: [{ field, message }]`   |
| E-mail déjà utilisé                      | `409`                                       |
| Utilisateur introuvable                  | `404`                                       |

<!-- @feature:zod,express-validator -->
Une feature de validation est active : `src/middlewares/userValidation.js` valide les
entrées au niveau des routes, place les données normalisées dans `req.validated` et
répond `400` en cas d'erreur. `UserService` conserve sa propre validation métier.
<!-- /@feature:zod,express-validator -->
<!-- @not-feature:zod,express-validator -->
Aucune feature de validation n'est active : `UserService` applique sa propre validation
métier.
<!-- /@not-feature:zod,express-validator -->
<!-- @feature:postgres,mysql,mongoose,sequelize -->

## Base de données

Les utilisateurs sont stockés en base via le repository correspondant et la connexion
est configurée dans `src/config/database.js`. Le fichier `docker-compose.yml` permet de
lancer la base en local.

La connexion est attendue avant `app.listen` : si la base est indisponible, le serveur
affiche un message explicite et s'arrête avec le code de sortie `1`.

```bash
docker compose up -d
<!-- @feature:postgres,mysql,sequelize -->
npm run db:migrate
npm run db:seed
<!-- /@feature:postgres,mysql,sequelize -->
<!-- @feature:mongoose -->
npm run db:seed
<!-- /@feature:mongoose -->
npm run dev
```

<!-- @feature:postgres,mysql,sequelize -->
Lancez la base et les migrations avant `npm test`.

<!-- /@feature:postgres,mysql,sequelize -->
<!-- @feature:mongoose -->
Avec MongoDB, aucune migration n'est nécessaire.

<!-- /@feature:mongoose -->
<!-- @feature:sequelize -->
Avec Sequelize, le dialecte (`postgres` ou `mysql`) et le pilote (`pg` ou `mysql2`) sont
choisis à la génération ; les migrations versionnées sont gérées par Umzug dans
`src/db/migrations/`.

<!-- /@feature:sequelize -->

- Les identifiants sont des UUID et les champs internes ne sont pas exposés par l'API.
<!-- /@feature:postgres,mysql,mongoose,sequelize -->
<!-- @feature:eslint-prettier,upload,mail,swagger,pm2,docker,ci -->

## Outils

Les outils suivants ont été ajoutés à la génération :

<!-- @feature:eslint-prettier -->
- `eslint-prettier` : `npm run lint` vérifie le code avec ESLint (flat config) et
  `npm run format:check` vérifie le formatage Prettier.
<!-- /@feature:eslint-prettier -->
<!-- @feature:upload -->
- `upload` : route `POST /api/upload` avec Multer (stockage mémoire, limite de 5 Mo,
  filtre de types activé) et erreurs JSON `400` (type refusé ou fichier absent) ou `413`
  (fichier trop volumineux).
<!-- /@feature:upload -->
<!-- @feature:mail -->
- `mail` : service `src/services/mailService.js` et route `POST /api/mail/example` ; les
  tests utilisent un transport injecté, sans serveur SMTP réel.
<!-- /@feature:mail -->
<!-- @feature:swagger -->
- `swagger` : `/api-docs` documente exactement les routes `/api` montées dans
  l'application, y compris celles ajoutées par `upload` et `mail` lorsqu'ils sont
  présents.
<!-- /@feature:swagger -->
<!-- @feature:pm2 -->
- `pm2` : `ecosystem.config.cjs` lit `.env` et lance `src/server.js` ; utilisez
  `npm run pm2:start`, `npm run pm2:stop` et `npm run pm2:delete`.
<!-- /@feature:pm2 -->
<!-- @feature:docker -->
- `docker` : `Dockerfile` (image `node:22-alpine`, utilisateur non-root `node`) et
  `.dockerignore` ; le fichier `.env` n'est pas copié dans l'image, passez les variables
  à l'exécution (`docker run --env-file .env ...`).
<!-- /@feature:docker -->
<!-- @feature:ci -->
- `ci` : `.github/workflows/ci.yml` exécute `npm ci`, `npm run lint` (si ESLint est
  configuré) et `npm test` sous Node.js 22.
<!-- /@feature:ci -->
<!-- /@feature:eslint-prettier,upload,mail,swagger,pm2,docker,ci -->

## Personnalisation

<!-- @template:web -->
- Ajoutez des routes web dans `src/routes/web.js`.
- Créez des vues EJS dans `src/views/`.
<!-- /@template:web -->
- Ajoutez des routes API dans `src/routes/api.js`.
- Créez des contrôleurs dans `src/controllers/`.
- Ajoutez vos modèles dans `src/models/` (voir `src/models/README.md`).

La configuration Express se trouve dans `src/app.js`, la configuration d'environnement
dans `src/config/env.js` et le démarrage du serveur dans `src/server.js`.
