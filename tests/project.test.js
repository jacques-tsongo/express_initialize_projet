import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import express from "express";
import supertest from "supertest";
import { generateProject } from "../src/generator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const tmpRoot = path.join(projectRoot, ".tmp");

process.env.NODE_ENV = "test";

async function createGeneratedProject() {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, "project-test-"));
  const targetDir = path.join(base, "mon-projet");
  await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
  });
  return { base, targetDir };
}

function runInProduction(script) {
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd: projectRoot,
    encoding: "utf-8",
    env: { ...process.env, NODE_ENV: "production" },
  });
  assert.equal(result.status, 0, result.stderr);
  const line = result.stdout.split(/\r?\n/).find((entry) => entry.startsWith("RESULT:"));
  assert.ok(line, `Résultat introuvable dans la sortie : ${result.stdout}`);
  return JSON.parse(line.slice("RESULT:".length));
}

test("les routes du projet généré répondent correctement", async () => {
  const { base, targetDir } = await createGeneratedProject();
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);

    const welcome = await supertest(app).get("/");
    assert.equal(welcome.status, 200);
    assert.match(welcome.text, /Node\.js/);

    const home = await supertest(app).get("/home");
    assert.equal(home.status, 200);
    assert.match(home.text, /Accueil/);

    const health = await supertest(app).get("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);
    assert.equal(health.body.status, "OK");

    const webNotFound = await supertest(app).get("/route-inconnue");
    assert.equal(webNotFound.status, 404);
    assert.match(webNotFound.text, /404/);

    const apiNotFound = await supertest(app).get("/api/route-inconnue");
    assert.equal(apiNotFound.status, 404);
    assert.equal(apiNotFound.body.success, false);
    assert.equal(apiNotFound.body.status, 404);

    const invalidJson = await supertest(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{ json invalide");
    assert.equal(invalidJson.status, 400);
    assert.match(invalidJson.headers["content-type"], /application\/json/);
    assert.equal(invalidJson.body.success, false);
    assert.equal(invalidJson.body.status, 400);

    const prodInvalidJson = runInProduction(`
import supertest from "supertest";
const { default: app } = await import(${JSON.stringify(appUrl)});
const response = await supertest(app)
  .post("/api/health")
  .set("Content-Type", "application/json")
  .send("{ json invalide");
console.log("RESULT:" + JSON.stringify({ status: response.status, body: response.body }));
`);
    assert.equal(prodInvalidJson.status, 400);
    assert.equal(prodInvalidJson.body.success, false);
    assert.equal(prodInvalidJson.body.error, undefined);
    assert.equal(prodInvalidJson.body.stack, undefined);
  } finally {
    console.error = originalConsoleError;
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le projet généré applique les en-têtes de sécurité et CORS", async () => {
  const { base, targetDir } = await createGeneratedProject();
  try {
    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);

    const page = await supertest(app).get("/");
    assert.equal(page.status, 200);
    assert.equal(page.headers["x-powered-by"], undefined);
    const csp = page.headers["content-security-policy"];
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
    assert.match(csp, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
    assert.match(csp, /script-src 'self'/);
    assert.match(csp, /img-src 'self' data:/);
    assert.match(page.headers["x-content-type-options"], /nosniff/);
    assert.match(page.headers["x-frame-options"], /SAMEORIGIN/);

    const css = await supertest(app).get("/css/style.css");
    assert.equal(css.status, 200);
    assert.match(css.headers["content-type"], /text\/css/);

    const corsAllowed = await supertest(app)
      .get("/api/health")
      .set("Origin", "http://localhost:3000");
    assert.equal(corsAllowed.headers["access-control-allow-origin"], "http://localhost:3000");
    assert.equal(corsAllowed.headers["access-control-allow-credentials"], "true");

    const corsDenied = await supertest(app)
      .get("/api/health")
      .set("Origin", "http://non-autorisee.example");
    assert.equal(corsDenied.headers["access-control-allow-origin"], undefined);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("les routes /api sont limitées en nombre de requêtes", async () => {
  const { base, targetDir } = await createGeneratedProject();
  try {
    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);

    let response;
    for (let index = 0; index < 105; index += 1) {
      response = await supertest(app).get("/api/health");
      if (response.status === 429) {
        break;
      }
    }

    assert.equal(response.status, 429);
    assert.equal(response.body.success, false);
    assert.equal(response.body.status, 429);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le gestionnaire d'erreurs web affiche une vue d'erreur avec le bon code", async () => {
  const { base, targetDir } = await createGeneratedProject();
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const errorHandlerUrl = pathToFileURL(
      path.join(targetDir, "src", "middlewares", "errorHandler.js")
    ).href;
    const viewsDir = path.join(targetDir, "src", "views");
    const { errorHandler } = await import(errorHandlerUrl);

    const app = express();
    app.set("view engine", "ejs");
    app.set("views", viewsDir);
    app.get("/boom", () => {
      throw new Error("secret interne");
    });
    app.use(errorHandler);

    const response = await supertest(app).get("/boom");
    assert.equal(response.status, 500);
    assert.match(response.text, /<p class="error-code">500<\/p>/);
    assert.doesNotMatch(response.text, /<p class="error-code">404<\/p>/);

    const prodResponse = runInProduction(`
import express from "express";
import supertest from "supertest";
const { errorHandler } = await import(${JSON.stringify(errorHandlerUrl)});
const app = express();
app.set("view engine", "ejs");
app.set("views", ${JSON.stringify(viewsDir)});
app.get("/boom", () => {
  throw new Error("secret interne");
});
app.use(errorHandler);
const response = await supertest(app).get("/boom");
console.log("RESULT:" + JSON.stringify({ status: response.status, text: response.text }));
`);
    assert.equal(prodResponse.status, 500);
    assert.match(prodResponse.text, /<p class="error-code">500<\/p>/);
    assert.doesNotMatch(prodResponse.text, /secret interne/);
  } finally {
    console.error = originalConsoleError;
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le gestionnaire d'erreurs délègue si les en-têtes sont déjà envoyés", async () => {
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const { errorHandler } = await import(
      pathToFileURL(
        path.join(projectRoot, "templates", "base", "src", "middlewares", "errorHandler.js")
      ).href
    );
    assert.equal(errorHandler.length, 4);
    const err = new Error("boom");
    let received = null;
    const res = { headersSent: true };
    errorHandler(err, { originalUrl: "/", method: "GET" }, res, (value) => {
      received = value;
    });
    assert.equal(received, err);
  } finally {
    console.error = originalConsoleError;
  }
});
