# create-express-node-project

Générateur npm pour créer rapidement une application Node.js, Express.js et EJS avec une structure MVC simple.

## Fonctionnalités

- Application Express 5 avec moteur de vues EJS.
- Routes web et API séparées.
- Middlewares 404 et gestion des erreurs.
- Fichiers statiques, CSS natif et ressources incluses.
- Création d'un fichier `.env` à partir de `.env.example`.
- Aucun lancement automatique de `npm install`.
- Génération indépendante du répertoire depuis lequel la commande est exécutée.

## Prérequis

- Node.js >= 18
- npm

## Utilisation

Commande officielle avec npm :

```bash
npm create express-node-project mon-projet
```

npm transmet `mon-projet` au générateur comme argument positionnel.

Alternative avec npx :

```bash
npx create-express-node-project mon-projet
```

Le générateur refuse de remplacer un dossier existant.

## Après la génération

```bash
cd mon-projet
npm install
npm run dev
```

Puis ouvrez <http://localhost:3000>.

## Structure générée

```text
mon-projet/
├── public/
│   ├── css/style.css
│   ├── js/app.js
│   └── images/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/app.config.js
│   ├── routes/web.js
│   ├── routes/api.js
│   ├── controllers/HomeController.js
│   ├── models/README.md
│   ├── middlewares/notFound.js
│   ├── middlewares/errorHandler.js
│   └── views/
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Routes

| Méthode | Route | Réponse |
|---|---|---|
| GET | `/` | Page de présentation |
| GET | `/home` | Page d'accueil |
| GET | `/api/health` | Vérification JSON |

## Personnalisation

- Modifiez les routes web dans `src/routes/web.js`.
- Modifiez les routes API dans `src/routes/api.js`.
- Ajoutez la logique HTTP dans `src/controllers/`.
- Ajoutez les vues indépendantes dans `src/views/`.
- Consultez `src/models/README.md` pour intégrer des modèles sans base de données imposée.
- Configurez `APP_NAME`, `NODE_ENV` et `PORT` dans `.env`.

## Développement du générateur

```bash
npm test
node bin/index.js mon-projet-test
npm pack --dry-run
```

Le nom publié est `create-express-node-project` (version actuelle : `1.0.1`). Aucune
dépendance n'est installée automatiquement dans le projet généré.

## Licence

MIT

## Dépôt

<https://github.com/jacques-tsongo/express_initialize_projet>
