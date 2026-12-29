import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { generateProject, loadFeatures } from "../src/generator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const tmpRoot = path.join(projectRoot, ".tmp");

process.env.NODE_ENV = "test";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "sql-features-test-"));
}

async function generateSqlProject(featureId) {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, `sql-features-${featureId}-`));
  const targetDir = path.join(base, "mon-projet");
  const result = await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
    features: [featureId],
  });
  return { base, targetDir, result };
}

function runNodeScript(targetDir, script, env = {}) {
  return spawnSync(process.execPath, [script], {
    cwd: targetDir,
    encoding: "utf-8",
    timeout: 30000,
    env: {
      ...process.env,
      NODE_ENV: "development",
      DB_HOST: "127.0.0.1",
      DB_PORT: "1",
      ...env,
    },
  });
}

async function assertSqlFeature({
  id,
  driver,
  version,
  databaseLabel,
  port,
  image,
  composeDbCheck,
  databasePattern,
  repositoryPatterns,
  seedPattern,
}) {
  const { base, targetDir, result } = await generateSqlProject(id);
  try {
    assert.deepEqual(result.features, [id]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies[driver], version);
    assert.equal(pkg.scripts["db:migrate"], "node src/db/migrate.js");
    assert.equal(pkg.scripts["db:seed"], "node src/db/seed.js");

    const envExample = fs.readFileSync(path.join(targetDir, ".env.example"), "utf-8");
    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    assert.equal(env, envExample);
    assert.match(envExample, /^DB_HOST=localhost$/m);
    assert.match(envExample, new RegExp(`^DB_PORT=${port}$`, "m"));
    assert.match(envExample, /^DB_USER=app$/m);
    assert.match(envExample, /^DB_PASSWORD=app$/m);
    assert.match(envExample, /^DB_NAME=express_app$/m);

    const generatedFiles = [
      ["src", "config", "database.js"],
      ["src", "repositories", "SqlUserRepository.js"],
      ["src", "db", "migrate.js"],
      ["src", "db", "seed.js"],
    ];
    for (const parts of generatedFiles) {
      assert.ok(fs.existsSync(path.join(targetDir, ...parts)), `Fichier manquant : ${parts.join("/")}`);
    }

    const repositoryEntry = fs.readFileSync(
      path.join(targetDir, "src", "repositories", "UserRepository.js"),
      "utf-8"
    );
    assert.doesNotMatch(repositoryEntry, /@inject:/);
    assert.match(
      repositoryEntry,
      /import \{ SqlUserRepository \} from "\.\/SqlUserRepository\.js";/
    );
    assert.match(repositoryEntry, /UserRepositoryImplementation = SqlUserRepository;/);

    const usersTestContent = fs.readFileSync(
      path.join(targetDir, "test", "users.test.js"),
      "utf-8"
    );
    assert.doesNotMatch(usersTestContent, /@inject:/);
    assert.match(usersTestContent, /after\(async \(\) => \{\s*await closeDatabase\(\);/);

    const serverContent = fs.readFileSync(path.join(targetDir, "src", "server.js"), "utf-8");
    assert.doesNotMatch(serverContent, /@inject:/);
    assert.match(serverContent, /await connectDatabase\(\);/);
    assert.ok(
      serverContent.indexOf("await connectDatabase();") <
        serverContent.indexOf("const server = app.listen"),
      "La connexion à la base doit être attendue avant app.listen"
    );

    const databaseContent = fs.readFileSync(
      path.join(targetDir, "src", "config", "database.js"),
      "utf-8"
    );
    assert.match(databaseContent, databasePattern);
    assert.match(databaseContent, /export async function connectDatabase\(\)/);

    const repositoryContent = fs.readFileSync(
      path.join(targetDir, "src", "repositories", "SqlUserRepository.js"),
      "utf-8"
    );
    for (const pattern of repositoryPatterns) {
      assert.match(repositoryContent, pattern);
    }

    const migrateContent = fs.readFileSync(
      path.join(targetDir, "src", "db", "migrate.js"),
      "utf-8"
    );
    assert.match(migrateContent, /CREATE TABLE IF NOT EXISTS users/);
    assert.match(migrateContent, /PRIMARY KEY/);

    const seedContent = fs.readFileSync(path.join(targetDir, "src", "db", "seed.js"), "utf-8");
    assert.match(seedContent, seedPattern);

    const composeContent = fs.readFileSync(path.join(targetDir, "docker-compose.yml"), "utf-8");
    assert.match(composeContent, new RegExp(`image: ${image}`));
    assert.match(composeContent, composeDbCheck);

    const memoryModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "InMemoryUserRepository.js")).href
    );
    const databaseModule = await import(
      pathToFileURL(path.join(targetDir, "src", "config", "database.js")).href
    );
    const sqlModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "SqlUserRepository.js")).href
    );
    try {
      const methodsOf = (RepositoryClass) =>
        Object.getOwnPropertyNames(RepositoryClass.prototype)
          .filter((name) => name !== "constructor")
          .sort();
      assert.deepEqual(
        methodsOf(sqlModule.SqlUserRepository),
        methodsOf(memoryModule.InMemoryUserRepository)
      );

      assert.throws(
        () => databaseModule.loadDatabaseConfig({ DB_PORT: "abc" }),
        /DB_PORT doit être un entier/
      );
      assert.deepEqual(
        databaseModule.loadDatabaseConfig({
          DB_HOST: "db.local",
          DB_PORT: "1234",
          DB_USER: "user",
          DB_PASSWORD: "secret",
          DB_NAME: "appdb",
        }),
        { host: "db.local", port: 1234, user: "user", password: "secret", database: "appdb" }
      );
    } finally {
      await databaseModule.closeDatabase().catch(() => {});
    }

    const migrateFailure = runNodeScript(targetDir, path.join("src", "db", "migrate.js"));
    assert.equal(migrateFailure.status, 1, migrateFailure.stdout + migrateFailure.stderr);
    const migrateOutput = `${migrateFailure.stdout}${migrateFailure.stderr}`;
    assert.match(migrateOutput, /Migration impossible/);
    assert.match(migrateOutput, new RegExp(`Connexion à ${databaseLabel} impossible`));
    assert.match(migrateOutput, /docker compose up -d/);

    const seedFailure = runNodeScript(targetDir, path.join("src", "db", "seed.js"));
    assert.equal(seedFailure.status, 1, seedFailure.stdout + seedFailure.stderr);
    const seedOutput = `${seedFailure.stdout}${seedFailure.stderr}`;
    assert.match(seedOutput, /Seed impossible/);
    assert.match(seedOutput, new RegExp(`Connexion à ${databaseLabel} impossible`));

    const serverFailure = runNodeScript(targetDir, path.join("src", "server.js"), {
      PORT: "3999",
    });
    assert.equal(serverFailure.status, 1, serverFailure.stdout + serverFailure.stderr);
    const serverOutput = `${serverFailure.stdout}${serverFailure.stderr}`;
    assert.match(serverOutput, new RegExp(`Connexion à ${databaseLabel} impossible`));
    assert.match(serverOutput, /docker compose up -d/);
    assert.doesNotMatch(serverOutput, /Serveur en cours d'exécution/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
}

test("la feature postgres ajoute le pool, le repository SQL, les scripts et docker compose", async () => {
  await assertSqlFeature({
    id: "postgres",
    driver: "pg",
    version: "^8.23.1",
    databaseLabel: "PostgreSQL",
    port: 5432,
    image: "postgres:17-alpine",
    composeDbCheck: /POSTGRES_DB: express_app/,
    databasePattern: /new Pool\(/,
    repositoryPatterns: [
      /VALUES \(\$1, \$2, \$3, \$4\)/,
      /WHERE id = \$1/,
      /RETURNING/,
    ],
    seedPattern: /ON CONFLICT DO NOTHING/,
  });
});

test("la feature mysql ajoute le pool, le repository SQL, les scripts et docker compose", async () => {
  await assertSqlFeature({
    id: "mysql",
    driver: "mysql2",
    version: "^3.27.0",
    databaseLabel: "MySQL",
    port: 3306,
    image: "mysql:8.4",
    composeDbCheck: /MYSQL_DATABASE: express_app/,
    databasePattern: /createPool\(/,
    repositoryPatterns: [
      /VALUES \(\?, \?, \?, \?\)/,
      /WHERE id = \?/,
      /pool\.execute\(/,
    ],
    seedPattern: /ON DUPLICATE KEY UPDATE/,
  });
});

test("les features postgres et mysql sont exclusives entre elles et avec mongoose et sequelize", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        features: ["postgres", "mysql"],
      }),
      /Features incompatibles/
    );
    assert.equal(fs.existsSync(targetDir), false);

    const registry = await loadFeatures();
    for (const id of ["postgres", "mysql"]) {
      const feature = registry.get(id);
      for (const other of ["postgres", "mysql", "mongoose", "sequelize"]) {
        if (other !== id) {
          assert.ok(feature.conflicts.includes(other), `${id} doit être en conflit avec ${other}`);
        }
      }
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
