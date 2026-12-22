# Guide de développement

## Prérequis

- Node.js >= 18
- npm

## Tester en local

```bash
# Afficher l'aide
node bin/index.js --help

# Générer un projet de test
node bin/index.js mon-projet-test

# Puis dans le projet généré
cd mon-projet-test
npm install
npm run dev
```

Le package est nommé `create-express-node-project`. Une fois publié, les commandes
utilisateur sont `npm create express-node-project <nom-du-projet>` et
`npx create-express-node-project <nom-du-projet>`.

## Tests automatisés

```bash
npm test
```

Les tests couvrent :
- la validation du nom de projet ;
- la génération du projet et des fichiers attendus ;
- la protection contre l'écrasement d'un dossier existant ;
- le fonctionnement des routes du projet généré (après installation des dépendances) ;
- la présence du template dans le package (`npm pack --dry-run`).

## Vérification du package

```bash
npm pack --dry-run
```

## Publication (plus tard)

La publication npm n'est pas effectuée dans ce travail. Quand elle sera souhaitée :
1. vérifier la version dans `package.json` et que `create-express-node-project` est disponible ;
2. exécuter `npm test` ;
3. exécuter `npm pack --dry-run` ;
4. se connecter avec `npm login`, puis publier avec `npm publish`.
