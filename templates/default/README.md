# Mon projet Express

Application générée avec `create-express-node-project`.

## Démarrage

```bash
npm install
npm run dev
```

Le serveur démarre par défaut sur `http://localhost:3000` (configurable via `.env`).

## Scripts

- `npm run dev` : démarre le serveur en développement avec nodemon.
- `npm start` : démarre le serveur en mode production.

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
│   │   └── app.config.js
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
│       └── 404.ejs
├── .env
├── .env.example
├── .gitignore
└── package.json
```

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

La configuration Express se trouve dans `src/app.js` et le démarrage du serveur dans `src/server.js`.
