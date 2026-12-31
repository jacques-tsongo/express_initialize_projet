import test from "node:test";
import assert from "node:assert/strict";
import supertest from "supertest";

process.env.NODE_ENV = "test";

const { default: app } = await import("../src/app.js");
const { env } = await import("../src/config/env.js");
const request = supertest(app);

test("GET /api/health renvoie un état OK", async () => {
  const response = await request.get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.status, "OK");
});

test("une route API inconnue renvoie une 404 JSON", async () => {
  const response = await request.get("/api/route-inconnue");
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 404);
});

test("un JSON invalide sur l'API renvoie une 400 JSON", async () => {
  const response = await request
    .post("/api/health")
    .set("Content-Type", "application/json")
    .send("{ json invalide");
  assert.equal(response.status, 400);
  assert.match(response.headers["content-type"], /application\/json/);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 400);
});

test("les en-têtes de sécurité sont présents", async () => {
  const response = await request.get("/api/health");
  assert.equal(response.headers["x-powered-by"], undefined);
  assert.match(response.headers["x-content-type-options"], /nosniff/);
  const csp = response.headers["content-security-policy"];
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
  assert.match(csp, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
});

test("CORS autorise les origines configurées et refuse les autres", async () => {
  const allowedOrigin = env.corsOrigins[0];
  const allowed = await request.get("/api/health").set("Origin", allowedOrigin);
  assert.equal(allowed.headers["access-control-allow-origin"], allowedOrigin);
  assert.equal(allowed.headers["access-control-allow-credentials"], "true");

  const denied = await request
    .get("/api/health")
    .set("Origin", "http://origine-non-autorisee.example");
  assert.equal(denied.headers["access-control-allow-origin"], undefined);
});

test("les routes /api sont limitées en nombre de requêtes", async () => {
  let response;
  for (let index = 0; index < 105; index += 1) {
    response = await request.get("/api/health");
    if (response.status === 429) {
      break;
    }
  }
  assert.equal(response.status, 429);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 429);
});
