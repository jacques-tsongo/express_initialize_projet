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

Le CLI pose ensuite quelques questions (type de projet, base de données, validation, outils)
puis installe les dépendances avec le gestionnaire détecté (`npm`, `pnpm` ou `yarn`) et
initialise un dépôt Git.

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
- Des middlewares 404 et gestion d'erreurs
- Des vues EJS complètes (sans layouts/partials)
- Fichiers statiques (`public/css`, `public/js`, `public/images`)
- Configuration centralisée et validée dans `src/config/env.js`, via `.env` / `.env.example`
- Sécurité : `helmet` avec CSP pour Google Fonts et les ressources locales, `cors` restreint aux origines de `CORS_ORIGINS`, limitation à 100 requêtes par 15 minutes sur `/api`
- Journaux structurés avec `pino` et `pino-http` (`pino-pretty` en développement)
- Tests du projet généré (`node --test` + `supertest`) dans `test/`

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
├── package.json
└── README.md
```

Le template `api` retire les fichiers web (`public/`, `src/views/`,
`src/routes/web.js`, `src/controllers/HomeController.js`, `test/web.test.js`).

## Routes disponibles (projet généré)

| Méthode | Route | Description |
|---|---|---|
| GET | `/` | Page de présentation Node.js & Express.js |
| GET | `/home` | Page de bienvenue |
| GET | `/api/health` | Vérification API (JSON) |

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
- CSS vanilla

Aucune base de données n'est imposée.

## Développement du générateur (ce dépôt)

```bash
# Lancer les tests
npm test

# Tester la génération en local
node bin/index.js mon-projet-test --yes --no-install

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
│   ├── base/             # Socle du projet généré
│   └── features/         # Features optionnelles (base de données, validation, outils)
├── tests/                # Tests automatisés (node:test)
├── docs/
├── package.json
└── README.md
```

## Licence

MIT
