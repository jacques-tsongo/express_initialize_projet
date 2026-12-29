import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const dockerfile = fs.readFileSync(path.join(rootDir, "Dockerfile"), "utf-8");
const dockerignore = fs.readFileSync(path.join(rootDir, ".dockerignore"), "utf-8");

test("le Dockerfile utilise un utilisateur non-root et démarre le serveur", () => {
  assert.match(dockerfile, /^FROM node:22-/m);
  assert.match(dockerfile, /^USER node$/m);
  assert.doesNotMatch(dockerfile, /^USER root$/m);
  assert.match(dockerfile, /^CMD \["node", "src\/server\.js"\]$/m);
  assert.match(dockerfile, /^EXPOSE 3000$/m);
  assert.match(dockerfile, /npm ci --omit=dev/);
});

test("le fichier .dockerignore exclut les secrets et les dépendances locales", () => {
  const ignored = dockerignore
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  for (const entry of ["node_modules/", ".git/", ".env"]) {
    assert.ok(ignored.includes(entry), `Entrée manquante dans .dockerignore : ${entry}`);
  }
});
