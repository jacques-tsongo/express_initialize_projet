import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateProjectName, validateTargetDir } from "../src/validator.js";

test("validateProjectName accepte les noms valides", () => {
  assert.deepEqual(validateProjectName("mon-projet"), {
    valid: true,
    name: "mon-projet",
    packageName: "mon-projet",
  });
  assert.equal(validateProjectName("app").valid, true);
  assert.equal(validateProjectName("mon.projet_1").valid, true);
});

test("validateProjectName refuse les noms invalides", () => {
  for (const name of ["", "   ", "Mon-Projet", "mon projet", "a/b", "..", "a\\b", "é"]) {
    const result = validateProjectName(name);
    assert.equal(result.valid, false, `nom attendu invalide: ${JSON.stringify(name)}`);
    assert.ok(result.message);
  }
  assert.equal(validateProjectName("a".repeat(215)).valid, false);
  assert.equal(validateProjectName(undefined).valid, false);
});

test("validateTargetDir accepte un dossier inexistant ou vide et refuse le reste", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "validator-test-"));
  try {
    assert.equal(validateTargetDir(path.join(base, "nouveau")).valid, true);

    const vide = path.join(base, "vide");
    fs.mkdirSync(vide);
    assert.equal(validateTargetDir(vide).valid, true);

    const plein = path.join(base, "plein");
    fs.mkdirSync(plein);
    fs.writeFileSync(path.join(plein, "fichier.txt"), "contenu");
    assert.equal(validateTargetDir(plein).valid, false);

    const fichier = path.join(base, "fichier.txt");
    fs.writeFileSync(fichier, "contenu");
    assert.equal(validateTargetDir(fichier).valid, false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
