import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generateProject } from "../src/generator.js";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "generator-test-"));
}

test("generateProject génère un projet dans un dossier temporaire", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    const result = await generateProject({
      projectName: "mon-projet",
      packageName: "mon-projet",
      targetDir,
    });

    assert.equal(result.targetDir, targetDir);
    assert.ok(fs.existsSync(path.join(targetDir, "package.json")));
    assert.ok(fs.existsSync(path.join(targetDir, "src", "app.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "src", "views", "error.ejs")));
    assert.ok(fs.existsSync(path.join(targetDir, ".env")));
    assert.ok(fs.existsSync(path.join(targetDir, ".env.example")));
    assert.ok(fs.existsSync(path.join(targetDir, ".gitignore")));
    assert.equal(fs.existsSync(path.join(targetDir, "gitignore")), false);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.name, "mon-projet");
    assert.match(pkg.engines.node, />=22/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le socle généré contient la sécurité, les journaux et les tests", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await generateProject({
      projectName: "mon-projet",
      packageName: "mon-projet",
      targetDir,
    });

    assert.ok(fs.existsSync(path.join(targetDir, "src", "config", "env.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "src", "config", "logger.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "api.test.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "web.test.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "env.test.js")));

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.scripts.test, "node --test");
    assert.equal(pkg.scripts.dev, "node --watch src/server.js");
    assert.equal(pkg.devDependencies.nodemon, undefined);
    assert.equal(pkg.devDependencies["pino-pretty"], "^13.2.0");
    assert.equal(pkg.devDependencies.supertest, "^7.3.2");
    assert.equal(pkg.dependencies.helmet, "^9.0.0");
    assert.equal(pkg.dependencies.cors, "^2.8.6");
    assert.equal(pkg.dependencies["express-rate-limit"], "^8.7.6");
    assert.equal(pkg.dependencies.pino, "^10.4.0");
    assert.equal(pkg.dependencies["pino-http"], "^11.0.0");

    const envExample = fs.readFileSync(path.join(targetDir, ".env.example"), "utf-8");
    assert.match(
      envExample,
      /^CORS_ORIGINS=http:\/\/localhost:3000,http:\/\/127\.0\.0\.1:3000$/m
    );
    assert.equal(envExample, fs.readFileSync(path.join(targetDir, ".env"), "utf-8"));

    const serverContent = fs.readFileSync(path.join(targetDir, "src", "server.js"), "utf-8");
    assert.match(serverContent, /process\.on\("SIGINT"/);
    assert.match(serverContent, /process\.on\("SIGTERM"/);
    assert.match(serverContent, /server\.close\(/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("generateProject refuse d'écraser un dossier non vide", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "existant");
    fs.mkdirSync(targetDir);
    fs.writeFileSync(path.join(targetDir, "important.txt"), "à conserver");

    await assert.rejects(
      generateProject({ projectName: "existant", packageName: "existant", targetDir }),
      /existe déjà/
    );

    assert.equal(fs.readFileSync(path.join(targetDir, "important.txt"), "utf-8"), "à conserver");
    assert.equal(fs.existsSync(path.join(targetDir, "package.json")), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("generateProject nettoie le dossier créé si la génération échoue", async () => {
  const base = makeTempDir();
  try {
    const templateDir = path.join(base, "template-casse");
    fs.mkdirSync(templateDir);
    fs.writeFileSync(path.join(templateDir, "package.json"), "{ json invalide");
    fs.writeFileSync(path.join(templateDir, ".env.example"), "PORT=3000\n");

    const targetDir = path.join(base, "projet");
    await assert.rejects(
      generateProject({
        projectName: "projet",
        packageName: "projet",
        targetDir,
        templateDir,
      })
    );

    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("generateProject nettoie un dossier vide préexistant si la génération échoue", async () => {
  const base = makeTempDir();
  try {
    const templateDir = path.join(base, "template-casse");
    fs.mkdirSync(templateDir);
    fs.writeFileSync(path.join(templateDir, "package.json"), "{ json invalide");
    fs.writeFileSync(path.join(templateDir, ".env.example"), "PORT=3000\n");

    const targetDir = path.join(base, "vide");
    fs.mkdirSync(targetDir);
    await assert.rejects(
      generateProject({
        projectName: "vide",
        packageName: "vide",
        targetDir,
        templateDir,
      })
    );

    assert.equal(fs.existsSync(targetDir), true);
    assert.deepEqual(fs.readdirSync(targetDir), []);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
