import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workflowPath = path.resolve(__dirname, "..", ".github", "workflows", "ci.yml");
const workflow = fs.readFileSync(workflowPath, "utf-8");

test("le workflow GitHub Actions installe les dépendances, lance le lint et les tests", () => {
  assert.match(workflow, /^name: CI$/m);
  assert.match(workflow, /^on:$/m);
  assert.match(workflow, /runs-on: ubuntu-latest/);
  assert.match(workflow, /uses: actions\/checkout@v4/);
  assert.match(workflow, /uses: actions\/setup-node@v4/);
  assert.match(workflow, /node-version: 22/);
  assert.match(workflow, /run: npm ci/);
  assert.match(workflow, /run: npm run lint/);
  assert.match(workflow, /run: npm test/);
});
