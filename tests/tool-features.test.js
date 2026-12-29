import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateProject } from "../src/generator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const tmpRoot = path.join(projectRoot, ".tmp");
const eslintBin = path.join(projectRoot, "node_modules", "eslint", "bin", "eslint.js");
const prettierBin = path.join(projectRoot, "node_modules", "prettier", "bin", "prettier.cjs");

process.env.NODE_ENV = "test";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "tool-features-test-"));
}

async function generateToolProject(toolIds, extra = {}) {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, "tool-features-"));
  const targetDir = path.join(base, "mon-projet");
  const result = await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
    features: toolIds,
    ...extra,
  });
  return { base, targetDir, result };
}

function runNodeBin(binPath, args, cwd) {
  return spawnSync(process.execPath, [binPath, ...args], {
    cwd,
    encoding: "utf-8",
    timeout: 60000,
  });
}

test("la feature eslint-prettier ajoute la flat config, prettier et les scripts", async () => {
  const { base, targetDir, result } = await generateToolProject(["eslint-prettier"]);
  try {
    assert.deepEqual(result.features, ["eslint-prettier"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.devDependencies.eslint, "^10.17.0");
    assert.equal(pkg.devDependencies["@eslint/js"], "^10.0.1");
    assert.equal(pkg.devDependencies.globals, "^17.15.1");
    assert.equal(pkg.devDependencies["eslint-config-prettier"], "^10.2.0");
    assert.equal(pkg.devDependencies.prettier, "^3.10.3");
    assert.equal(pkg.scripts.lint, "eslint .");
    assert.equal(pkg.scripts["lint:fix"], "eslint . --fix");
    assert.equal(pkg.scripts.format, "prettier --write .");
    assert.equal(pkg.scripts["format:check"], "prettier --check .");

    const eslintConfig = fs.readFileSync(path.join(targetDir, "eslint.config.js"), "utf-8");
    assert.match(eslintConfig, /@eslint\/js/);
    assert.match(eslintConfig, /eslint-config-prettier\/flat/);
    assert.match(eslintConfig, /globals\.node/);
    assert.doesNotMatch(eslintConfig, /@inject:/);
    assert.ok(fs.existsSync(path.join(targetDir, ".prettierrc.json")));
    assert.ok(fs.existsSync(path.join(targetDir, ".prettierignore")));
    const prettierConfig = JSON.parse(
      fs.readFileSync(path.join(targetDir, ".prettierrc.json"), "utf-8")
    );
    assert.equal(prettierConfig.printWidth, 100);

    const lint = runNodeBin(eslintBin, ["."], targetDir);
    assert.equal(lint.status, 0, `${lint.stdout}\n${lint.stderr}`);

    const formatCheck = runNodeBin(prettierBin, ["--check", "."], targetDir);
    assert.equal(formatCheck.status, 0, `${formatCheck.stdout}\n${formatCheck.stderr}`);

    const badFile = path.join(targetDir, "src", "bad.js");
    fs.writeFileSync(badFile, "const unusedVariable = 1;\n");
    try {
      const failedLint = runNodeBin(eslintBin, ["."], targetDir);
      assert.equal(failedLint.status, 1);
      assert.match(`${failedLint.stdout}${failedLint.stderr}`, /no-unused-vars/);
    } finally {
      fs.rmSync(badFile, { force: true });
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
