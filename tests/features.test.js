import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import supertest from "supertest";
import { generateProject } from "../src/generator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const fixturesDir = path.join(__dirname, "fixtures", "features");
const tmpRoot = path.join(projectRoot, ".tmp");

process.env.NODE_ENV = "test";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "features-test-"));
}

async function generateInTmp(features, extra = {}) {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, "features-test-"));
  const targetDir = path.join(base, "mon-projet");
  const result = await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
    featuresDir: fixturesDir,
    features,
    ...extra,
  });
  return { base, targetDir, result };
}

test("sans feature, le socle est généré sans marqueurs", async () => {
  const { base, targetDir, result } = await generateInTmp([]);
  try {
    assert.deepEqual(result.features, []);
    assert.equal(fs.existsSync(path.join(targetDir, "src", "views", "error.ejs")), true);
    assert.equal(fs.existsSync(path.join(targetDir, ".gitignore")), true);

    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    const serverContent = fs.readFileSync(path.join(targetDir, "src", "server.js"), "utf-8");
    assert.doesNotMatch(appContent, /@inject:/);
    assert.doesNotMatch(serverContent, /@inject:/);
    assert.doesNotMatch(appContent, /sampleRoutes/);
    assert.match(appContent, /app\.use\(notFoundHandler\);/);
    assert.match(serverContent, /app\.listen\(PORT/);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.name, "mon-projet");
    assert.equal(pkg.dependencies["sample-lib"], undefined);
    assert.equal(pkg.scripts["sample:run"], undefined);

    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    assert.match(env, /^PORT=3000$/m);
    assert.doesNotMatch(env, /SAMPLE_FLAG/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("une feature factice ajoute fichiers, dépendances, scripts, env et injections", async () => {
  const { base, targetDir, result } = await generateInTmp(["sample"]);
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(result.features, ["sample"]);
    assert.ok(fs.existsSync(path.join(targetDir, "src", "routes", "sample.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "src", "middlewares", "sample.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "public", "sample.txt")));

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies["sample-lib"], "^1.2.3");
    assert.equal(pkg.devDependencies["sample-dev"], "^4.5.6");
    assert.equal(pkg.scripts["sample:run"], "node -e \"console.log('sample')\"");
    assert.equal(pkg.scripts.start, "node src/server.js");

    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    const envExample = fs.readFileSync(path.join(targetDir, ".env.example"), "utf-8");
    assert.equal(env, envExample);
    assert.match(env, /^SAMPLE_FLAG=enabled$/m);
    assert.match(env, /^PORT=3000$/m);

    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    const serverContent = fs.readFileSync(path.join(targetDir, "src", "server.js"), "utf-8");
    assert.doesNotMatch(appContent, /@inject:/);
    assert.doesNotMatch(serverContent, /@inject:/);
    assert.match(appContent, /import sampleRoutes from "\.\/routes\/sample\.js";/);
    assert.match(appContent, /import \{ sampleMiddleware \} from "\.\/middlewares\/sample\.js";/);
    assert.ok(appContent.indexOf("app.use(sampleMiddleware);") < appContent.indexOf('app.use("/", webRoutes);'));
    assert.ok(appContent.indexOf('app.use("/sample", sampleRoutes);') > appContent.indexOf('app.use("/api", apiRoutes);'));
    assert.ok(appContent.indexOf('app.use("/sample", sampleRoutes);') < appContent.indexOf("app.use(notFoundHandler);"));
    assert.ok(serverContent.indexOf("const sampleStartup = true;") < serverContent.indexOf("const server = app.listen"));
    assert.match(serverContent, /const sampleShutdown = true;/);

    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);
    const response = await supertest(app).get("/sample");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { feature: "sample" });
  } finally {
    console.error = originalConsoleError;
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("requires ajoute automatiquement les features dépendantes", async () => {
  const { base, targetDir, result } = await generateInTmp(["dependent"]);
  try {
    assert.deepEqual(result.features, ["sample", "dependent"]);
    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    assert.doesNotMatch(appContent, /@inject:/);
    assert.match(appContent, /app\.use\("\/sample", sampleRoutes\);/);
    assert.match(appContent, /app\.use\("\/dependent"/);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies["sample-lib"], "^1.2.3");
    assert.equal(pkg.dependencies["dependent-lib"], "^1.0.0");
    assert.equal(pkg.scripts["dependent:run"], "node -e \"console.log('dependent')\"");

    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    assert.match(env, /^SAMPLE_FLAG=enabled$/m);
    assert.match(env, /^DEPENDENT_FLAG=yes$/m);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("deux features incompatibles sont refusées", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        featuresDir: fixturesDir,
        features: ["sample", "conflict"],
      }),
      /Features incompatibles/
    );
    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("deux features qui écrivent le même fichier sont refusées", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        featuresDir: fixturesDir,
        features: ["sample", "duplicate-files"],
      }),
      /Conflit de fichiers.*src\/routes\/sample\.js/
    );
    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("un marqueur d'injection absent provoque une erreur", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        featuresDir: fixturesDir,
        features: ["missing-marker"],
      }),
      /Marqueur d'injection introuvable.*inexistant/
    );
    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("une feature inconnue provoque une erreur", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        featuresDir: fixturesDir,
        features: ["inconnue"],
      }),
      /Feature inconnue/
    );
    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("une feature avec option utilise son variant par défaut", async () => {
  const { base, targetDir } = await generateInTmp(["variant"]);
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies["variant-a"], "^1.0.0");
    assert.equal(pkg.dependencies["variant-b"], undefined);
    assert.equal(fs.readFileSync(path.join(targetDir, "common.txt"), "utf-8").trim(), "common");
    assert.equal(fs.readFileSync(path.join(targetDir, "mode.txt"), "utf-8").trim(), "a");
    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    assert.match(env, /^VARIANT_MODE=a$/m);
    const serverContent = fs.readFileSync(path.join(targetDir, "src", "server.js"), "utf-8");
    assert.match(serverContent, /variantStartup = true/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("une feature avec option utilise le variant demandé", async () => {
  const { base, targetDir } = await generateInTmp(["variant"], {
    featureOptions: { variant: { mode: "b" } },
  });
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies["variant-a"], undefined);
    assert.equal(pkg.dependencies["variant-b"], "^2.0.0");
    assert.equal(fs.readFileSync(path.join(targetDir, "mode.txt"), "utf-8").trim(), "b");
    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    assert.match(env, /^VARIANT_MODE=b$/m);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("une valeur d'option invalide est refusée", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        featuresDir: fixturesDir,
        features: ["variant"],
        featureOptions: { variant: { mode: "c" } },
      }),
      /Valeur invalide pour l'option "mode".*variant/
    );
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        featuresDir: fixturesDir,
        features: ["variant"],
        featureOptions: { variant: { inconnue: "a" } },
      }),
      /Option inconnue "inconnue".*variant/
    );
    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
