export default {
  id: "eslint-prettier",
  label: "ESLint + Prettier",
  group: "tools",
  devDependencies: {
    "@eslint/js": "^10.0.1",
    "eslint": "^10.17.0",
    "eslint-config-prettier": "^10.2.0",
    "globals": "^17.15.1",
    "prettier": "^3.10.3",
  },
  scripts: {
    lint: "eslint .",
    "lint:fix": "eslint . --fix",
    format: "prettier --write .",
    "format:check": "prettier --check .",
  },
  conflicts: [],
};
