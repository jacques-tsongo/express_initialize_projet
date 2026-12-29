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

## Configuration

Toutes les variables d'environnement sont lues et validées dans `src/config/env.js`.
Une valeur invalide empêche le démarrage avec un message explicite.

| Variable | Description | Valeur par défaut |
|---|---|---|
| `APP_NAME` | Nom affiché de l'application | `My Express Application` |
| `NODE_ENV` | `development`, `test` ou `production` | `development` |
| `PORT` | Port d'écoute (entier entre 1 et 65535) | `3000` |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules, avec `http://` ou `https://` | `http://localhost:3000` |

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
│   │   └── HomeController.js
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
│   └── web.test.js
├── .env
├── .env.example
├── .gitignore
└── package.json
```

Le template `api` ne contient pas `public/`, `src/views/`, `src/routes/web.js`,
`src/controllers/HomeController.js` ni `test/web.test.js`.

## Routes disponibles

- `GET /` : page de présentation Node.js / Express.js.
- `GET /home` : page d'accueil de l'application.
- `GET /api/health` : endpoint de vérification (JSON).

## Personnalisation

- Ajoutez des routes web dans `src/routes/web.js`.
- Ajoutez des routes API dans `src/routes/api.js`.
- Créez des contrôleurs dans `src/controllers/`.
- Créez des vues EJS dans `src/views/`.
- Ajoutez vos modèles dans `src/models/` (voir `src/models/README.md`).

La configuration Express se trouve dans `src/app.js`, la configuration d'environnement
dans `src/config/env.js` et le démarrage du serveur dans `src/server.js`.
