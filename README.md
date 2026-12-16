# create-express-ejs-generate

Générateur npm pour créer rapidement une application **Node.js + Express.js + EJS** avec une architecture MVC simple, prête à l'emploi.

## Objectif

Créer un nouveau projet Express demande souvent de répéter les mêmes étapes : initialiser le serveur, configurer EJS, organiser les routes, préparer les middlewares, ajouter les fichiers statiques, etc.

`create-express-ejs-generate` automatise cette mise en place avec une seule commande, tout en conservant **Express.js natif** et une structure claire inspirée des conventions MVC.

## Prérequis

- Node.js >= 18
- npm

## Utilisation

### Avec npm create

```bash
npm create express-ejs-generate mon-projet
```

### Avec npx

```bash
npx create-express-ejs-generate mon-projet
```

### Puis lancer le projet

```bash
cd mon-projet
npm install
npm run dev
```

Ouvrez ensuite [http://localhost:3000](http://localhost:3000).

> Le générateur ne lance pas `npm install` automatiquement.

## Ce que le générateur crée

- Un serveur Express 5 fonctionnel (`src/server.js`)
- Une application Express préconfigurée (`src/app.js`)
- EJS configuré comme moteur de vues
- Routes séparées : web (`src/routes/web.js`) et API (`src/routes/api.js`)
- Un contrôleur initial (`src/controllers/HomeController.js`)
- Des middlewares 404 et gestion d'erreurs
- Des vues EJS complètes (sans layouts/partials)
- Fichiers statiques (`public/css`, `public/js`, `public/images`)
- Configuration via `.env` / `.env.example`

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
├── package.json
└── README.md
```

## Routes disponibles (projet généré)

| Méthode | Route | Description |
|---|---|---|
| GET | `/` | Page de présentation Node.js & Express.js |
| GET | `/home` | Page de bienvenue |
| GET | `/api/health` | Vérification API (JSON) |

## Technologies utilisées

- [Node.js](https://nodejs.org/) (ES Modules)
- [Express 5](https://expressjs.com/)
- [EJS](https://ejs.co/)
- [dotenv](https://github.com/motdotla/dotenv)
- [nodemon](https://nodemon.io/) (développement)
- CSS vanilla

Aucune base de données n'est imposée.

## Développement du générateur (ce dépôt)

```bash
# Lancer les tests
npm test

# Tester la génération en local
node bin/index.js mon-projet-test

# Vérifier le contenu du package npm
npm pack --dry-run
```

## Structure du dépôt générateur

```text
.
├── bin/
│   └── index.js          # Point d'entrée CLI
├── src/
│   ├── cli.js            # Analyse des arguments et orchestration
│   ├── generator.js      # Copie du template et génération
│   └── validator.js      # Validation du nom et du dossier cible
├── templates/
│   └── default/          # Template du projet généré
├── tests/                # Tests automatisés (node:test)
├── docs/
├── package.json
└── README.md
```

## Licence

MIT
