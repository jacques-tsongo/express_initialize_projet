import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const binPath = path.resolve(__dirname, "..", "bin", "index.js");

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

test("le CLI refuse l'absence de nom de projet", () => {
  const result = runCli([]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nom du projet est requis/);
});

test("le CLI affiche l'aide", () => {
  const result = runCli(["--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /--help/);
});

test("le CLI génère un projet avec le nom du dossier", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-test-"));
  try {
    const result = spawnSync(process.execPath, [binPath, "mon-projet"], {
      cwd,
      encoding: "utf-8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(path.join(cwd, "mon-projet", "package.json")));
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});
