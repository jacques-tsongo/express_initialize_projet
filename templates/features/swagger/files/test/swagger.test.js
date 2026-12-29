import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { Router } from "express";
import supertest from "supertest";
import { buildSwaggerDocument } from "../src/docs/swagger.js";
import docsRoutes, { openApiDocumentHandler } from "../src/routes/docs.js";

function createTestApp() {
  const app = express();
  const apiRouter = Router();
  apiRouter.get("/health", (req, res) => res.json({ status: "OK" }));
  apiRouter.get("/users", (req, res) => res.json([]));
  apiRouter.get("/users/:id", (req, res) => res.json({}));
  apiRouter.post("/users", (req, res) => res.status(201).json({}));
  apiRouter.put("/users/:id", (req, res) => res.json({}));
  apiRouter.delete("/users/:id", (req, res) => res.status(204).end());

  app.get("/", (req, res) => res.send("Accueil"));
  app.use("/api", apiRouter);
  app.get("/api-docs.json", openApiDocumentHandler);
  app.use("/api-docs", docsRoutes);
  return app;
}

test("buildSwaggerDocument documente exactement les routes API existantes", () => {
  const document = buildSwaggerDocument(createTestApp());
  assert.equal(document.openapi, "3.0.3");
  assert.deepEqual(Object.keys(document.paths), ["/api/health", "/api/users", "/api/users/{id}"]);
  assert.deepEqual(Object.keys(document.paths["/api/health"]), ["get"]);
  assert.deepEqual(Object.keys(document.paths["/api/users"]), ["get", "post"]);
  assert.deepEqual(Object.keys(document.paths["/api/users/{id}"]), ["delete", "get", "put"]);
  assert.deepEqual(document.paths["/api/users/{id}"].get.parameters, [
    { name: "id", in: "path", required: true, schema: { type: "string" } },
  ]);
});

test("GET /api-docs/json et /api-docs.json renvoient le document OpenAPI", async () => {
  const request = supertest(createTestApp());
  for (const endpoint of ["/api-docs/json", "/api-docs.json", "/api-docs/swagger.json"]) {
    const response = await request.get(endpoint);
    assert.equal(response.status, 200);
    assert.equal(response.body.openapi, "3.0.3");
    assert.deepEqual(Object.keys(response.body.paths), [
      "/api/health",
      "/api/users",
      "/api/users/{id}",
    ]);
  }
});

test("GET /api-docs sert l'interface Swagger UI", async () => {
  const request = supertest(createTestApp());
  for (const endpoint of ["/api-docs", "/api-docs/"]) {
    const response = await request.get(endpoint);
    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /text\/html/);
    assert.match(response.text, /swagger-ui/);
  }
});
