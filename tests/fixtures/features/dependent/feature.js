export default {
  id: "dependent",
  label: "Feature dépendante",
  group: "outils",
  dependencies: {
    "dependent-lib": "^1.0.0",
  },
  scripts: {
    "dependent:run": "node -e \"console.log('dependent')\"",
  },
  env: {
    DEPENDENT_FLAG: "yes",
  },
  inject: {
    routes: 'app.use("/dependent", (req, res) => res.json({ ok: true }));',
  },
  requires: ["sample"],
  conflicts: [],
};
