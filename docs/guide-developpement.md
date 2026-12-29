# Guide de développement (générateur)

## Prérequis

- Node.js >= 22
- npm

## Tester en local

```bash
# Afficher l'aide
node bin/index.js --help

# Générer un projet de test sans question ni installation
node bin/index.js mon-projet-test --yes --no-install --no-git

# Puis dans le projet généré
cd mon-projet-test
npm install
npm test
npm run dev
```

Le projet généré contient ses propres tests (`test/env.test.js`, `test/api.test.js`,
`test/users.test.js` et `test/web.test.js` pour le template web). Avec une feature de
validation, il ajoute `test/userValidation.test.js`.

## Tests automatisés

```bash
npm test
```

Les tests couvrent :
- la validation du nom de projet ;
- la génération du projet et des fichiers attendus ;
- la composition modulaire du socle et des features ;
- les options du CLI, le mode non interactif et la détection du gestionnaire de paquets ;
- la protection contre l'écrasement d'un dossier existant ;
- la validation de la configuration du projet généré (`src/config/env.js`) ;
- les en-têtes de sécurité (helmet/CSP), CORS, la limitation de requêtes sur `/api`
  et les journaux `pino` ;
- l'arrêt propre du serveur sur `SIGINT` et `SIGTERM` ;
- le CRUD users en couches, y compris les cas d'erreur `400`, `404` et `409` ;
- les features de validation `zod` et `express-validator` sur toutes les routes users,
  cas d'erreur compris, ainsi que leurs tests unitaires ;
- les features de bases de données SQL `postgres` et `mysql` : dépendances, scripts
  `db:migrate` et `db:seed`, variables `DB_*`, `docker-compose.yml`, parité d'interface
  des repositories, conflits entre features et échec de connexion clair avant
  `app.listen` (code de sortie `1`) ;
- le fonctionnement des routes du projet généré (après installation des dépendances) ;
- les tests du projet généré (`test/env.test.js`, `test/api.test.js`,
  `test/users.test.js`, `test/web.test.js`, et `test/userValidation.test.js` avec une
  feature de validation) ;
- la présence du template dans le package (`npm pack --dry-run`).

## Validation d'un projet avec base SQL

```bash
node bin/index.js mon-projet-sql --yes --no-install --no-git --db postgres
cd mon-projet-sql
docker compose up -d
npm install
npm run db:migrate
npm run db:seed
npm test
npm run dev
```

Refaire `npm run db:seed` puis vérifier qu'il n'y a aucun doublon, et tester le CRUD
complet (`GET/POST/PUT/DELETE /api/users`). Sans Docker, utilisez une base PostgreSQL ou
MySQL locale et adaptez `DB_*` dans `.env`.

## Vérification du package

```bash
npm pack --dry-run
```

## Publication (plus tard)

La publication npm n'est pas effectuée dans ce travail. Quand elle sera souhaitée :
1. vérifier la version dans `package.json` ;
2. exécuter `npm test` ;
3. exécuter `npm pack --dry-run` ;
4. puis `npm publish` (avec les accès appropriés).
