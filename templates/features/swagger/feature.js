export default {
  id: "swagger",
  label: "Documentation API (Swagger UI)",
  group: "tools",
  dependencies: {
    "swagger-ui-express": "^5.0.1",
  },
  inject: {
    imports: 'import docsRoutes, { openApiDocumentHandler } from "./routes/docs.js";',
    routes: [
      'app.get("/api-docs.json", openApiDocumentHandler);',
      'app.use("/api-docs", docsRoutes);',
    ],
  },
  conflicts: [],
};
