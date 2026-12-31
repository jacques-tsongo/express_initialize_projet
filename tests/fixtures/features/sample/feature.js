export default {
  id: "sample",
  label: "Feature d'exemple",
  group: "outils",
  dependencies: {
    "sample-lib": "^1.2.3",
  },
  devDependencies: {
    "sample-dev": "^4.5.6",
  },
  scripts: {
    "sample:run": "node -e \"console.log('sample')\"",
  },
  env: {
    SAMPLE_FLAG: "enabled",
  },
  inject: {
    imports: 'import sampleRoutes from "./routes/sample.js";\nimport { sampleMiddleware } from "./middlewares/sample.js";',
    middlewares: "app.use(sampleMiddleware);",
    routes: 'app.use("/sample", sampleRoutes);',
    startup: "const sampleStartup = true;",
    shutdown: "const sampleShutdown = true;",
  },
  requires: [],
  conflicts: [],
};
