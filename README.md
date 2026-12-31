# create-new-project-express

Générateur npm pour créer rapidement une application Node.js, Express.js et EJS avec une structure MVC simple.

## Objectif

Créer un nouveau projet Express demande souvent de répéter les mêmes étapes : initialiser le serveur, configurer EJS, organiser les routes, préparer les middlewares, ajouter les fichiers statiques, etc.

`create-express-ejs-generate` automatise cette mise en place avec une seule commande, tout en conservant **Express.js natif** et une structure claire inspirée des conventions MVC.

## Prérequis

- Node.js >= 22
- npm

## Utilisation

Commande officielle avec npm :

```bash
npm create new-project-express mon-projet
```

npm transmet `mon-projet` au générateur comme argument positionnel.

Alternative avec npx :

```bash
npx create-express-ejs-generate mon-projet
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

Le générateur refuse de remplacer un dossier existant.

## Après la génération

```bash
cd mon-projet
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
│   ├── css/style.css
│   ├── js/app.js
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
├── package.json
└── README.md
```

## Routes disponibles (projet généré)

| Méthode | Route | Réponse |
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

## Développement du générateur

```bash
npm test

# Tester la génération en local
node bin/index.js mon-projet-test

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
