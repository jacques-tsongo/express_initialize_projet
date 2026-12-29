import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import supertest from "supertest";
import { generateProject } from "../src/generator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const tmpRoot = path.join(projectRoot, ".tmp");

process.env.NODE_ENV = "test";

test("le template api génère une API seule fonctionnelle", async () => {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, "api-test-"));
  const targetDir = path.join(base, "api-projet");
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const result = await generateProject({
      projectName: "api-projet",
      packageName: "api-projet",
      targetDir,
      template: "api",
    });
    assert.equal(result.template, "api");

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.name, "api-projet");
    assert.equal(pkg.dependencies.ejs, undefined);
    assert.equal(pkg.dependencies.express, "^5.1.0");
    assert.equal(pkg.dependencies.helmet, "^9.0.0");
    assert.equal(pkg.dependencies.cors, "^2.8.6");
    assert.equal(pkg.dependencies["express-rate-limit"], "^8.7.6");
    assert.equal(pkg.dependencies.pino, "^10.4.0");
    assert.equal(pkg.dependencies["pino-http"], "^11.0.0");
    assert.equal(pkg.scripts.test, "node --test");
    assert.equal(pkg.devDependencies.supertest, "^7.3.2");
    assert.equal(pkg.devDependencies.nodemon, undefined);

    assert.equal(fs.existsSync(path.join(targetDir, "src", "views")), false);
    assert.equal(fs.existsSync(path.join(targetDir, "public")), false);
    assert.equal(fs.existsSync(path.join(targetDir, "src", "routes", "web.js")), false);
    assert.equal(
      fs.existsSync(path.join(targetDir, "src", "controllers", "HomeController.js")),
      false
    );
    assert.equal(fs.existsSync(path.join(targetDir, "test", "web.test.js")), false);
    assert.ok(fs.existsSync(path.join(targetDir, "test", "api.test.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "env.test.js")));

    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    assert.doesNotMatch(appContent, /webRoutes|view engine|express\.static|@inject:/);
    assert.match(appContent, /app\.use\("\/api", apiRoutes\);/);

    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);

    const health = await supertest(app).get("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const apiNotFound = await supertest(app).get("/api/inconnue");
    assert.equal(apiNotFound.status, 404);
    assert.equal(apiNotFound.body.success, false);

    const webNotFound = await supertest(app).get("/inconnue");
    assert.equal(webNotFound.status, 404);
    assert.equal(webNotFound.body.success, false);

    const invalidJson = await supertest(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{ json invalide");
    assert.equal(invalidJson.status, 400);
    assert.equal(invalidJson.body.success, false);
  } finally {
    console.error = originalConsoleError;
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("un template inconnu est refusé", async () => {
  const base = fs.mkdtempSync(path.join(tmpRoot, "api-test-"));
  try {
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir: path.join(base, "mon-projet"),
        template: "inconnu",
      }),
      /Template inconnu/
    );
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
