# Modèles

Ce dossier est prévu pour accueillir vos modèles de données.

Le projet généré n'impose aucune base de données. Vous êtes libre d'utiliser la solution de votre choix (MongoDB, PostgreSQL, MySQL, SQLite, fichiers, API externe, etc.) ou de ne pas en utiliser.

## Comment ajouter un modèle

1. Créez un fichier par modèle dans ce dossier (ex. `User.js`, `Product.js`).
2. Exportez une classe, un objet ou des fonctions selon votre approche.
3. Importez le modèle dans vos contrôleurs ou services lorsque vous en avez besoin.

## Exemple simple (sans base de données)

```js
// src/models/Example.js
export class Example {
  static all() {
    return [];
  }
}
```

## Bonnes pratiques

- Gardez un modèle par fichier.
- Donnez des noms explicites en PascalCase.
- Séparez la logique d'accès aux données (modèles) de la logique HTTP (contrôleurs).
- Ajoutez vos dépendances de base de données vous-même (ex. `mongoose`, `sequelize`, `prisma`) selon vos besoins.
