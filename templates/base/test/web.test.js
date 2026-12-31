import test from "node:test";
import assert from "node:assert/strict";
import supertest from "supertest";

process.env.NODE_ENV = "test";

const { default: app } = await import("../src/app.js");
const { env } = await import("../src/config/env.js");
const request = supertest(app);

test("GET / affiche la page de présentation", async () => {
  const response = await request.get("/");
  assert.equal(response.status, 200);
  assert.match(response.headers["content-type"], /text\/html/);
  assert.ok(response.text.includes(env.appName));
  assert.match(response.text, /Node\.js/);
  assert.match(response.text, /fonts\.googleapis\.com/);
});

test("GET /home affiche la page d'accueil", async () => {
  const response = await request.get("/home");
  assert.equal(response.status, 200);
  assert.match(response.text, /Accueil/);
});

test("une route web inconnue affiche la page 404", async () => {
  const response = await request.get("/route-inconnue");
  assert.equal(response.status, 404);
  assert.match(response.headers["content-type"], /text\/html/);
  assert.match(response.text, /<p class="error-code">404<\/p>/);
});

test("les fichiers statiques sont servis", async () => {
  const css = await request.get("/css/style.css");
  assert.equal(css.status, 200);
  assert.match(css.headers["content-type"], /text\/css/);

  const js = await request.get("/js/app.js");
  assert.equal(js.status, 200);
});

test("la CSP autorise les polices Google et les ressources locales", async () => {
  const response = await request.get("/");
  const csp = response.headers["content-security-policy"];
  assert.match(csp, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
  assert.match(csp, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /img-src 'self' data:/);
});
