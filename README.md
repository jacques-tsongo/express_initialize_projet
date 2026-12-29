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
- Des middlewares 404 et gestion d'erreurs (dont `HttpError` pour les erreurs métier)
- Un CRUD d'utilisateurs en couches (routes → contrôleurs → services → dépôts en mémoire)
- Des vues EJS complètes (sans layouts/partials)
- Fichiers statiques (`public/css`, `public/js`, `public/images`)
- Configuration centralisée et validée dans `src/config/env.js`, via `.env` / `.env.example`
- Sécurité : `helmet` avec CSP pour Google Fonts et les ressources locales, `cors` restreint aux origines de `CORS_ORIGINS`, limitation à 100 requêtes par 15 minutes sur `/api`
- Journaux structurés avec `pino` et `pino-http` (`pino-pretty` en développement)
- Tests du projet généré (`node --test` + `supertest`) dans `test/`
- Une feature de validation optionnelle : `zod` ou `express-validator`, qui ajoute
  `src/middlewares/userValidation.js` et ses tests unitaires
- Des features de base de données SQL optionnelles : `postgres` (`pg`) ou `mysql`
  (`mysql2`), avec pool de connexions, repository SQL, migrations, seed et
  `docker-compose.yml`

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

Avec une feature de base de données SQL, le projet contient aussi `docker-compose.yml`,
`src/config/database.js`, `src/repositories/SqlUserRepository.js`, `src/db/migrate.js`
et `src/db/seed.js`.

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
en mémoire (`src/repositories/InMemoryUserRepository.js`) ; une feature SQL la remplace
par `src/repositories/SqlUserRepository.js`, avec la même interface asynchrone. Les
erreurs métier passent par `src/errors/HttpError.js` et sont formatées par
`src/middlewares/errorHandler.js`.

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

## Bases de données SQL (features `postgres` et `mysql`)

Deux features de base de données sont disponibles avec `--db` :

| Feature | Pilote | Conteneur `docker-compose.yml` | Port par défaut |
|---|---|---|---|
| `postgres` | `pg` | `postgres:17-alpine` | `5432` |
| `mysql` | `mysql2` | `mysql:8.4` | `3306` |

`postgres`, `mysql`, `mongoose` et `sequelize` sont exclusives : une seule feature de
base de données peut être choisie par projet.

Chaque feature fournit :

- un pool de connexions dans `src/config/database.js` ;
- `src/repositories/SqlUserRepository.js`, qui implémente la même interface asynchrone
  que `src/repositories/InMemoryUserRepository.js` et n'utilise que des requêtes
  paramétrées (`$1`, `$2`... pour PostgreSQL, `?` pour MySQL) ;
- les scripts `npm run db:migrate` (crée la table `users`) et `npm run db:seed`
  (insère deux utilisateurs de démonstration, relançable sans doublon) ;
- les variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` et `DB_NAME` dans
  `.env.example` (valeurs de développement alignées sur `docker-compose.yml`) ;
- un `docker-compose.yml` pour lancer la base localement.

La connexion à la base est attendue **avant** `app.listen` : si elle échoue, le serveur
affiche un message clair et se termine avec le code de sortie `1`.

Mise en route avec Docker :

```bash
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Variables ajoutées par les features SQL :

| Variable | Description | Valeur par défaut (`postgres` / `mysql`) |
|---|---|---|
| `DB_HOST` | Hôte de la base | `localhost` |
| `DB_PORT` | Port de la base | `5432` / `3306` |
| `DB_USER` | Utilisateur | `app` |
| `DB_PASSWORD` | Mot de passe (développement uniquement) | `app` |
| `DB_NAME` | Nom de la base | `express_app` |

Un `DB_PORT` invalide produit un message de configuration explicite.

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
