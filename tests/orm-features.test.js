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
  return fs.mkdtempSync(path.join(os.tmpdir(), "orm-features-test-"));
}

async function generateOrmProject(featureId, extra = {}) {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, `orm-features-${featureId}-`));
  const targetDir = path.join(base, "mon-projet");
  const result = await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
    features: [featureId],
    ...extra,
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
      ...env,
    },
  });
}

test("la feature mongoose ajoute le modèle, le repository, le seed et docker compose", async () => {
  const { base, targetDir, result } = await generateOrmProject("mongoose");
  try {
    assert.deepEqual(result.features, ["mongoose"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.mongoose, "^9.13.7");
    assert.equal(pkg.scripts["db:seed"], "node src/db/seed.js");

    const envExample = fs.readFileSync(path.join(targetDir, ".env.example"), "utf-8");
    const env = fs.readFileSync(path.join(targetDir, ".env"), "utf-8");
    assert.equal(env, envExample);
    assert.match(
      envExample,
      /^MONGODB_URI=mongodb:\/\/app:app@localhost:27017\/express_app\?authSource=admin$/m
    );

    const generatedFiles = [
      ["src", "config", "database.js"],
      ["src", "models", "User.js"],
      ["src", "repositories", "MongooseUserRepository.js"],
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
      /import \{ MongooseUserRepository \} from "\.\/MongooseUserRepository\.js";/
    );
    assert.match(
      repositoryEntry,
      /UserRepositoryImplementation = MongooseUserRepository;/
    );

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
    assert.match(databaseContent, /mongoose\.connect\(/);
    assert.match(databaseContent, /export async function connectDatabase\(\)/);
    assert.match(databaseContent, /export async function closeDatabase\(\)/);

    const modelContent = fs.readFileSync(
      path.join(targetDir, "src", "models", "User.js"),
      "utf-8"
    );
    assert.match(modelContent, /randomUUID\(\)/);
    assert.match(modelContent, /_id:\s*\{\s*type: String/);
    assert.match(modelContent, /versionKey: false/);
    assert.match(modelContent, /delete ret\._id/);
    assert.doesNotMatch(modelContent, /type: Number/);

    const repositoryContent = fs.readFileSync(
      path.join(targetDir, "src", "repositories", "MongooseUserRepository.js"),
      "utf-8"
    );
    assert.match(repositoryContent, /User\.findById\(id\)/);
    assert.match(repositoryContent, /User\.findByIdAndUpdate\(/);
    assert.match(repositoryContent, /User\.findOne\(\{ email:/);
    assert.match(repositoryContent, /returnDocument: "after"/);
    assert.match(repositoryContent, /id: document\._id/);
    assert.doesNotMatch(repositoryContent, /__v/);

    const seedContent = fs.readFileSync(path.join(targetDir, "src", "db", "seed.js"), "utf-8");
    assert.match(seedContent, /\$setOnInsert/);
    assert.match(seedContent, /upsert: true/);
    assert.match(seedContent, /alice@example\.com/);

    const composeContent = fs.readFileSync(path.join(targetDir, "docker-compose.yml"), "utf-8");
    assert.match(composeContent, /image: mongo:8/);
    assert.match(composeContent, /MONGO_INITDB_DATABASE: express_app/);
    assert.match(composeContent, /MONGO_INITDB_ROOT_USERNAME: app/);

    const memoryModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "InMemoryUserRepository.js")).href
    );
    const databaseModule = await import(
      pathToFileURL(path.join(targetDir, "src", "config", "database.js")).href
    );
    const mongooseModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "MongooseUserRepository.js")).href
    );
    const modelModule = await import(
      pathToFileURL(path.join(targetDir, "src", "models", "User.js")).href
    );
    try {
      const methodsOf = (RepositoryClass) =>
        Object.getOwnPropertyNames(RepositoryClass.prototype)
          .filter((name) => name !== "constructor")
          .sort();
      assert.deepEqual(
        methodsOf(mongooseModule.MongooseUserRepository),
        methodsOf(memoryModule.InMemoryUserRepository)
      );

      assert.throws(
        () => databaseModule.loadDatabaseConfig({ MONGODB_URI: "http://localhost:27017" }),
        /MONGODB_URI doit être une URI valide/
      );
      assert.deepEqual(
        databaseModule.loadDatabaseConfig({ MONGODB_URI: "mongodb://localhost:27017/test" }),
        { uri: "mongodb://localhost:27017/test" }
      );
      assert.deepEqual(databaseModule.loadDatabaseConfig({}), {
        uri: "mongodb://app:app@localhost:27017/express_app?authSource=admin",
      });

      const user = new modelModule.User({ name: "Alice Martin", email: " ALICE@Example.com " });
      await user.validate();
      assert.match(user._id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      assert.equal(user.role, "user");
      assert.equal(user.email, "alice@example.com");

      const json = user.toJSON();
      assert.equal(json.id, user._id);
      assert.equal(json.name, "Alice Martin");
      assert.equal(json.email, "alice@example.com");
      assert.equal(json.role, "user");
      assert.equal(json._id, undefined);
      assert.equal(json.__v, undefined);
      assert.equal(json.createdAt, undefined);
      assert.equal(json.updatedAt, undefined);

      await assert.rejects(
        new modelModule.User({ name: "A", email: "invalid" }).validate(),
        /is shorter than the minimum allowed length|is not a valid email|Path `name`|Path `email`/
      );
    } finally {
      await databaseModule.closeDatabase().catch(() => {});
    }

    const seedFailure = runNodeScript(targetDir, path.join("src", "db", "seed.js"), {
      MONGODB_URI: "mongodb://127.0.0.1:1/express_app",
    });
    assert.equal(seedFailure.status, 1, seedFailure.stdout + seedFailure.stderr);
    const seedOutput = `${seedFailure.stdout}${seedFailure.stderr}`;
    assert.match(seedOutput, /Seed impossible/);
    assert.match(seedOutput, /Connexion à MongoDB impossible/);
    assert.match(seedOutput, /docker compose up -d/);

    const serverFailure = runNodeScript(targetDir, path.join("src", "server.js"), {
      PORT: "3999",
      MONGODB_URI: "mongodb://127.0.0.1:1/express_app",
    });
    assert.equal(serverFailure.status, 1, serverFailure.stdout + serverFailure.stderr);
    const serverOutput = `${serverFailure.stdout}${serverFailure.stderr}`;
    assert.match(serverOutput, /Connexion à MongoDB impossible/);
    assert.match(serverOutput, /docker compose up -d/);
    assert.doesNotMatch(serverOutput, /Serveur en cours d'exécution/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le service utilisateurs traduit un doublon Mongo (code 11000) en conflit 409", async () => {
  const { base, targetDir } = await generateOrmProject("mongoose");
  try {
    const repositoryModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "UserRepository.js")).href
    );
    const serviceModule = await import(
      pathToFileURL(path.join(targetDir, "src", "services", "UserService.js")).href
    );
    const originalCreate = repositoryModule.userRepository.create;
    const originalFindByEmail = repositoryModule.userRepository.findByEmail;
    repositoryModule.userRepository.findByEmail = async () => null;
    repositoryModule.userRepository.create = async () => {
      const error = new Error("E11000 duplicate key error");
      error.code = 11000;
      throw error;
    };
    try {
      await assert.rejects(
        serviceModule.UserService.create({
          name: "Alice Martin",
          email: "alice@example.com",
          role: "user",
        }),
        (error) => {
          assert.equal(error.statusCode, 409);
          assert.equal(error.message, "Un utilisateur avec cette adresse e-mail existe déjà.");
          return true;
        }
      );
    } finally {
      repositoryModule.userRepository.create = originalCreate;
      repositoryModule.userRepository.findByEmail = originalFindByEmail;
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature mongoose est exclusive avec postgres, mysql et sequelize", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        features: ["postgres", "mongoose"],
      }),
      /Features incompatibles/
    );
    assert.equal(fs.existsSync(targetDir), false);

    const registry = await loadFeatures();
    const feature = registry.get("mongoose");
    for (const other of ["postgres", "mysql", "sequelize"]) {
      assert.ok(feature.conflicts.includes(other), `mongoose doit être en conflit avec ${other}`);
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

async function assertSequelizeVariant({
  dialect,
  driver,
  driverVersion,
  otherDriver,
  port,
  databaseLabel,
  image,
  composeDbCheck,
}) {
  const { base, targetDir, result } = await generateOrmProject("sequelize", {
    featureOptions: { sequelize: { dialect } },
  });
  try {
    assert.deepEqual(result.features, ["sequelize"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.sequelize, "^6.37.8");
    assert.equal(pkg.dependencies.umzug, "^3.8.3");
    assert.equal(pkg.dependencies[driver], driverVersion);
    assert.equal(pkg.dependencies[otherDriver], undefined);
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
      ["src", "config", "dialect.js"],
      ["src", "models", "User.js"],
      ["src", "repositories", "SequelizeUserRepository.js"],
      ["src", "db", "migrator.js"],
      ["src", "db", "migrate.js"],
      ["src", "db", "seed.js"],
      ["src", "db", "migrations", "0001-create-users.js"],
    ];
    for (const parts of generatedFiles) {
      assert.ok(fs.existsSync(path.join(targetDir, ...parts)), `Fichier manquant : ${parts.join("/")}`);
    }

    const dialectContent = fs.readFileSync(
      path.join(targetDir, "src", "config", "dialect.js"),
      "utf-8"
    );
    assert.match(dialectContent, new RegExp(`export const dialect = "${dialect}";`));

    const repositoryEntry = fs.readFileSync(
      path.join(targetDir, "src", "repositories", "UserRepository.js"),
      "utf-8"
    );
    assert.doesNotMatch(repositoryEntry, /@inject:/);
    assert.match(
      repositoryEntry,
      /import \{ SequelizeUserRepository \} from "\.\/SequelizeUserRepository\.js";/
    );
    assert.match(
      repositoryEntry,
      /UserRepositoryImplementation = SequelizeUserRepository;/
    );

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
    assert.match(databaseContent, /new Sequelize\(\{/);
    assert.match(databaseContent, /await sequelize\.authenticate\(\)/);
    assert.match(databaseContent, /export async function connectDatabase\(\)/);
    assert.match(databaseContent, /export async function closeDatabase\(\)/);
    assert.doesNotMatch(databaseContent, /\.sync\(|alter:\s*true/);

    const modelContent = fs.readFileSync(
      path.join(targetDir, "src", "models", "User.js"),
      "utf-8"
    );
    assert.match(modelContent, /DataTypes\.UUID/);
    assert.match(modelContent, /DataTypes\.UUIDV4/);
    assert.match(modelContent, /unique: true/);
    assert.match(modelContent, /User\.prototype\.toJSON/);
    assert.doesNotMatch(modelContent, /autoIncrement|\.sync\(|alter:\s*true/);

    const repositoryContent = fs.readFileSync(
      path.join(targetDir, "src", "repositories", "SequelizeUserRepository.js"),
      "utf-8"
    );
    assert.match(repositoryContent, /User\.findByPk\(id/);
    assert.match(repositoryContent, /User\.create\(/);
    assert.match(repositoryContent, /user\.update\(/);
    assert.match(repositoryContent, /User\.destroy\(/);
    assert.match(repositoryContent, /User\.prototype|toUser\(user\)/);
    assert.doesNotMatch(repositoryContent, /autoIncrement|\.sync\(|alter:\s*true/);

    const migrationContent = fs.readFileSync(
      path.join(targetDir, "src", "db", "migrations", "0001-create-users.js"),
      "utf-8"
    );
    assert.match(migrationContent, /createTable\("users"/);
    assert.match(migrationContent, /DataTypes\.UUID/);
    assert.match(migrationContent, /unique: true/);
    assert.match(migrationContent, /dropTable\("users"\)/);
    assert.doesNotMatch(migrationContent, /autoIncrement/);

    const migratorContent = fs.readFileSync(
      path.join(targetDir, "src", "db", "migrator.js"),
      "utf-8"
    );
    assert.match(migratorContent, /new Umzug\(\{/);
    assert.match(migratorContent, /SequelizeStorage/);
    assert.match(migratorContent, /glob: \["\*\.js"/);

    const migrateContent = fs.readFileSync(
      path.join(targetDir, "src", "db", "migrate.js"),
      "utf-8"
    );
    assert.match(migrateContent, /await migrator\.up\(\)/);

    const seedContent = fs.readFileSync(path.join(targetDir, "src", "db", "seed.js"), "utf-8");
    assert.match(seedContent, /User\.findOrCreate\(/);
    assert.match(seedContent, /db:migrate/);

    const allSourceContent = [
      databaseContent,
      modelContent,
      repositoryContent,
      migrationContent,
      migratorContent,
      migrateContent,
      seedContent,
    ].join("\n");
    assert.doesNotMatch(allSourceContent, /\.sync\(|alter:\s*true|force:\s*true/);

    const composeContent = fs.readFileSync(path.join(targetDir, "docker-compose.yml"), "utf-8");
    assert.match(composeContent, new RegExp(`image: ${image}`));
    assert.match(composeContent, composeDbCheck);

    const memoryModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "InMemoryUserRepository.js")).href
    );
    const databaseModule = await import(
      pathToFileURL(path.join(targetDir, "src", "config", "database.js")).href
    );
    const sequelizeModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "SequelizeUserRepository.js")).href
    );
    const modelModule = await import(
      pathToFileURL(path.join(targetDir, "src", "models", "User.js")).href
    );
    try {
      const methodsOf = (RepositoryClass) =>
        Object.getOwnPropertyNames(RepositoryClass.prototype)
          .filter((name) => name !== "constructor")
          .sort();
      assert.deepEqual(
        methodsOf(sequelizeModule.SequelizeUserRepository),
        methodsOf(memoryModule.InMemoryUserRepository)
      );
      assert.equal(databaseModule.sequelize.getDialect(), dialect);

      assert.throws(
        () => databaseModule.loadDatabaseConfig({ DB_PORT: "abc" }),
        /DB_PORT doit être un entier/
      );
      assert.deepEqual(databaseModule.loadDatabaseConfig({}), {
        host: "localhost",
        port,
        user: "app",
        password: "app",
        database: "express_app",
      });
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

      const user = modelModule.User.build({
        name: "Alice Martin",
        email: " ALICE@Example.com ",
      });
      await user.validate();
      assert.match(
        user.id,
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
      assert.equal(user.name, "Alice Martin");
      assert.equal(user.email, "alice@example.com");
      assert.equal(user.role, "user");

      const json = user.toJSON();
      assert.deepEqual(Object.keys(json).sort(), ["email", "id", "name", "role"]);
      assert.equal(json.id, user.id);
      assert.equal(json.email, "alice@example.com");
      assert.equal(json.createdAt, undefined);
      assert.equal(json.updatedAt, undefined);

      await assert.rejects(
        modelModule.User.build({ name: "A", email: "invalide" }).validate(),
        /Validation error/
      );
    } finally {
      await databaseModule.closeDatabase().catch(() => {});
    }

    const seedFailure = runNodeScript(targetDir, path.join("src", "db", "seed.js"), {
      DB_HOST: "127.0.0.1",
      DB_PORT: "1",
    });
    assert.equal(seedFailure.status, 1, seedFailure.stdout + seedFailure.stderr);
    const seedOutput = `${seedFailure.stdout}${seedFailure.stderr}`;
    assert.match(seedOutput, /Seed impossible/);
    assert.match(seedOutput, new RegExp(`Connexion à ${databaseLabel} impossible`));
    assert.match(seedOutput, /docker compose up -d/);

    const migrateFailure = runNodeScript(targetDir, path.join("src", "db", "migrate.js"), {
      DB_HOST: "127.0.0.1",
      DB_PORT: "1",
    });
    assert.equal(migrateFailure.status, 1, migrateFailure.stdout + migrateFailure.stderr);
    const migrateOutput = `${migrateFailure.stdout}${migrateFailure.stderr}`;
    assert.match(migrateOutput, /Migration impossible/);
    assert.match(migrateOutput, new RegExp(`Connexion à ${databaseLabel} impossible`));
    assert.match(migrateOutput, /docker compose up -d/);

    const serverFailure = runNodeScript(targetDir, path.join("src", "server.js"), {
      PORT: "3999",
      DB_HOST: "127.0.0.1",
      DB_PORT: "1",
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

test("la feature sequelize avec le dialecte postgres installe pg, les migrations umzug et docker compose", async () => {
  await assertSequelizeVariant({
    dialect: "postgres",
    driver: "pg",
    driverVersion: "^8.23.1",
    otherDriver: "mysql2",
    port: 5432,
    databaseLabel: "PostgreSQL",
    image: "postgres:17-alpine",
    composeDbCheck: /POSTGRES_DB: express_app/,
  });
});

test("la feature sequelize avec le dialecte mysql installe mysql2, les migrations umzug et docker compose", async () => {
  await assertSequelizeVariant({
    dialect: "mysql",
    driver: "mysql2",
    driverVersion: "^3.27.0",
    otherDriver: "pg",
    port: 3306,
    databaseLabel: "MySQL",
    image: "mysql:8.4",
    composeDbCheck: /MYSQL_DATABASE: express_app/,
  });
});

test("le service utilisateurs traduit une erreur unique Sequelize en conflit 409", async () => {
  const { base, targetDir } = await generateOrmProject("sequelize");
  try {
    const repositoryModule = await import(
      pathToFileURL(path.join(targetDir, "src", "repositories", "UserRepository.js")).href
    );
    const serviceModule = await import(
      pathToFileURL(path.join(targetDir, "src", "services", "UserService.js")).href
    );
    const originalCreate = repositoryModule.userRepository.create;
    const originalFindByEmail = repositoryModule.userRepository.findByEmail;
    repositoryModule.userRepository.findByEmail = async () => null;
    repositoryModule.userRepository.create = async () => {
      const error = new Error("UniqueConstraintError");
      error.name = "SequelizeUniqueConstraintError";
      throw error;
    };
    try {
      await assert.rejects(
        serviceModule.UserService.create({
          name: "Alice Martin",
          email: "alice@example.com",
          role: "user",
        }),
        (error) => {
          assert.equal(error.statusCode, 409);
          assert.equal(error.message, "Un utilisateur avec cette adresse e-mail existe déjà.");
          return true;
        }
      );
    } finally {
      repositoryModule.userRepository.create = originalCreate;
      repositoryModule.userRepository.findByEmail = originalFindByEmail;
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature sequelize est exclusive avec postgres, mysql et mongoose", async () => {
  const base = makeTempDir();
  try {
    const targetDir = path.join(base, "mon-projet");
    await assert.rejects(
      generateProject({
        projectName: "mon-projet",
        packageName: "mon-projet",
        targetDir,
        features: ["mysql", "sequelize"],
      }),
      /Features incompatibles/
    );
    assert.equal(fs.existsSync(targetDir), false);

    const registry = await loadFeatures();
    const feature = registry.get("sequelize");
    for (const other of ["postgres", "mysql", "mongoose"]) {
      assert.ok(feature.conflicts.includes(other), `sequelize doit être en conflit avec ${other}`);
    }
    assert.equal(feature.option.key, "dialect");
    assert.deepEqual(
      feature.option.choices.map((choice) => choice.value),
      ["postgres", "mysql"]
    );
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
