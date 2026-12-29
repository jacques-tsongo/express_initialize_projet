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
npm run dev
```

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
- le fonctionnement des routes du projet généré (après installation des dépendances) ;
- la présence du template dans le package (`npm pack --dry-run`).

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
