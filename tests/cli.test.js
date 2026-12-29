import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  detectPackageManager,
  parseCliArgs,
  resolvePackageManager,
} from "../src/cli.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const binPath = path.join(projectRoot, "bin", "index.js");

function runCli(args) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    return spawnSync(process.execPath, [binPath, ...args], {
      cwd,
      encoding: "utf-8",
    });
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

function runCliIn(cwd, args) {
  return spawnSync(process.execPath, [binPath, ...args], {
    cwd,
    encoding: "utf-8",
  });
}

test("le CLI refuse une option inconnue", () => {
  const result = runCli(["mon-projet", "--toto"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Option inconnue/);
  assert.match(result.stderr, /--toto/);
});

test("le CLI refuse plusieurs arguments positionnels", () => {
  const result = runCli(["mon-projet", "autre-projet"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Un seul argument positionnel/);
});

test("le CLI refuse l'absence de nom de projet en mode non interactif", () => {
  const result = runCli([]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nom du projet est requis/);
});

test("le CLI refuse une valeur d'option invalide", () => {
  const templateResult = runCli([
    "mon-projet",
    "--yes",
    "--no-install",
    "--no-git",
    "--template",
    "autre",
  ]);
  assert.equal(templateResult.status, 1);
  assert.match(templateResult.stderr, /--template invalide/);

  const pmResult = runCli([
    "mon-projet",
    "--yes",
    "--no-install",
    "--no-git",
    "--pm",
    "bun",
  ]);
  assert.equal(pmResult.status, 1);
  assert.match(pmResult.stderr, /--pm invalide/);

  const toolsResult = runCli([
    "mon-projet",
    "--yes",
    "--no-install",
    "--no-git",
    "--tools",
    "inconnu",
  ]);
  assert.equal(toolsResult.status, 1);
  assert.match(toolsResult.stderr, /outil inconnu/);
});

test("le CLI refuse de rester bloqué sans terminal interactif et sans --yes", () => {
  const result = runCli(["mon-projet"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Terminal interactif requis/);
});

test("le CLI exige un nom avec --yes", () => {
  const result = runCli(["--yes"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nom du projet est requis/);
});

test("le CLI affiche l'aide avec toutes les options", () => {
  const result = runCli(["--help"]);
  assert.equal(result.status, 0);
  for (const option of [
    "--help",
    "--version",
    "--yes",
    "--template",
    "--db",
    "--dialect",
    "--validator",
    "--tools",
    "--no-install",
    "--no-git",
    "--pm",
  ]) {
    assert.match(result.stdout, new RegExp(option.replace("-", "\\-")));
  }
});

test("le CLI affiche la version", () => {
  const result = runCli(["--version"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout.trim(), /^\d+\.\d+\.\d+$/);
});

test("le CLI génère un projet avec --yes --no-install et garde les tirets", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = runCliIn(cwd, [
      "mon-projet",
      "--yes",
      "--no-install",
      "--no-git",
      "--pm",
      "npm",
    ]);
    assert.equal(result.status, 0, result.stderr);
    const pkg = JSON.parse(
      fs.readFileSync(path.join(cwd, "mon-projet", "package.json"), "utf-8")
    );
    assert.equal(pkg.name, "mon-projet");
    assert.ok(fs.existsSync(path.join(cwd, "mon-projet", "src", "app.js")));
    assert.equal(fs.existsSync(path.join(cwd, "mon-projet", ".git")), false);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("le CLI génère un projet API seule avec --template api", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = runCliIn(cwd, [
      "api-projet",
      "--yes",
      "--template",
      "api",
      "--no-install",
      "--no-git",
    ]);
    assert.equal(result.status, 0, result.stderr);
    const targetDir = path.join(cwd, "api-projet");
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.ejs, undefined);
    assert.equal(fs.existsSync(path.join(targetDir, "src", "views")), false);
    assert.equal(fs.existsSync(path.join(targetDir, "public")), false);
    assert.equal(fs.existsSync(path.join(targetDir, "src", "routes", "web.js")), false);
    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    assert.doesNotMatch(appContent, /view engine|webRoutes|express\.static/);
    assert.doesNotMatch(appContent, /@inject:/);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("le CLI initialise un dépôt Git par défaut", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = runCliIn(cwd, ["mon-projet", "--yes", "--no-install"]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(path.join(cwd, "mon-projet", ".git")));
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("le CLI génère un projet Sequelize avec le dialecte postgres par défaut", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = runCliIn(cwd, [
      "sequelize-projet",
      "--yes",
      "--no-install",
      "--no-git",
      "--db",
      "sequelize",
    ]);
    assert.equal(result.status, 0, result.stderr);
    const targetDir = path.join(cwd, "sequelize-projet");
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.sequelize, "^6.37.8");
    assert.equal(pkg.dependencies.umzug, "^3.8.3");
    assert.equal(pkg.dependencies.pg, "^8.23.1");
    assert.equal(pkg.dependencies.mysql2, undefined);
    assert.match(
      fs.readFileSync(path.join(targetDir, "src", "config", "dialect.js"), "utf-8"),
      /export const dialect = "postgres";/
    );
    assert.match(
      fs.readFileSync(path.join(targetDir, "docker-compose.yml"), "utf-8"),
      /image: postgres:17-alpine/
    );
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("le CLI génère un projet Sequelize avec --dialect mysql", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = runCliIn(cwd, [
      "sequelize-projet",
      "--yes",
      "--no-install",
      "--no-git",
      "--db",
      "sequelize",
      "--dialect",
      "mysql",
    ]);
    assert.equal(result.status, 0, result.stderr);
    const targetDir = path.join(cwd, "sequelize-projet");
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.sequelize, "^6.37.8");
    assert.equal(pkg.dependencies.umzug, "^3.8.3");
    assert.equal(pkg.dependencies.mysql2, "^3.27.0");
    assert.equal(pkg.dependencies.pg, undefined);
    assert.match(
      fs.readFileSync(path.join(targetDir, "src", "config", "dialect.js"), "utf-8"),
      /export const dialect = "mysql";/
    );
    assert.match(
      fs.readFileSync(path.join(targetDir, "docker-compose.yml"), "utf-8"),
      /image: mysql:8.4/
    );
    assert.match(
      fs.readFileSync(path.join(targetDir, ".env"), "utf-8"),
      /^DB_PORT=3306$/m
    );
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("le CLI refuse un dialecte invalide ou sans Sequelize", () => {
  const invalid = runCli([
    "mon-projet",
    "--yes",
    "--no-install",
    "--no-git",
    "--db",
    "sequelize",
    "--dialect",
    "oracle",
  ]);
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /--dialect invalide/);
  assert.match(invalid.stderr, /postgres, mysql/);

  const withoutSequelize = runCli([
    "mon-projet",
    "--yes",
    "--no-install",
    "--no-git",
    "--dialect",
    "mysql",
  ]);
  assert.equal(withoutSequelize.status, 1);
  assert.match(withoutSequelize.stderr, /--dialect utilisable uniquement avec --db sequelize/);
});

test("le CLI garde le projet et explique la commande si l'installation échoue", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const fakeBin = path.join(cwd, "fake-bin");
    fs.mkdirSync(fakeBin);
    if (process.platform === "win32") {
      fs.writeFileSync(path.join(fakeBin, "npm.cmd"), "@echo off\r\nexit /b 1\r\n");
    } else {
      const npmPath = path.join(fakeBin, "npm");
      fs.writeFileSync(npmPath, "#!/bin/sh\nexit 1\n");
      fs.chmodSync(npmPath, 0o755);
    }
    const result = spawnSync(
      process.execPath,
      [binPath, "mon-projet", "--yes", "--no-git"],
      {
        cwd,
        encoding: "utf-8",
        env: {
          ...process.env,
          PATH: `${fakeBin}${path.delimiter}${process.env.PATH ?? ""}`,
          npm_config_user_agent: "npm/10.9.0 node/v22.0.0",
        },
      }
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /installation des dépendances a échoué/i);
    assert.match(result.stderr, /npm install/);
    assert.ok(fs.existsSync(path.join(cwd, "mon-projet", "package.json")));
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("le CLI accepte --db none, --validator none et --tools none", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = runCliIn(cwd, [
      "mon-projet",
      "--yes",
      "--db",
      "none",
      "--validator",
      "none",
      "--tools",
      "none",
      "--no-install",
      "--no-git",
    ]);
    assert.equal(result.status, 0, result.stderr);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("parseCliArgs utilise les options négatives", () => {
  const parsed = parseCliArgs([
    "mon-projet",
    "--yes",
    "--template",
    "api",
    "--no-install",
    "--no-git",
    "--pm",
    "pnpm",
  ]);
  assert.equal(parsed.projectName, "mon-projet");
  assert.equal(parsed.yes, true);
  assert.equal(parsed.template, "api");
  assert.equal(parsed.install, false);
  assert.equal(parsed.git, false);
  assert.equal(parsed.pm, "pnpm");
});

test("le gestionnaire de paquets est détecté via npm_config_user_agent", () => {
  assert.equal(detectPackageManager("pnpm/9.1.0 npm/? node/v22.0.0"), "pnpm");
  assert.equal(detectPackageManager("yarn/1.22.22 npm/? node/v22.0.0"), "yarn");
  assert.equal(detectPackageManager("npm/10.9.0 node/v22.0.0"), "npm");
  assert.equal(detectPackageManager("bun/1.0.0"), "npm");
  assert.equal(detectPackageManager(undefined), "npm");
  assert.equal(resolvePackageManager(undefined, "pnpm/9.0.0"), "pnpm");
  assert.equal(resolvePackageManager("yarn", "pnpm/9.0.0"), "yarn");
});
