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
const prettierBin = path.join(projectRoot, "node_modules", "prettier", "bin", "prettier.cjs");

async function generateReadmeProject(name, options = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "readme-test-"));
  const targetDir = path.join(base, "mon-projet");
  const result = await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
    template: options.template ?? "web",
    features: options.features ?? [],
    featureOptions: options.featureOptions ?? {},
  });
  const readme = fs.readFileSync(path.join(targetDir, "README.md"), "utf-8");
  return { base, targetDir, result, readme };
}

test("le README du socle web ne décrit que les fonctionnalités présentes", async () => {
  const { base, readme } = await generateReadmeProject("socle");
  try {
    assert.match(readme, /^# Mon projet Express$/m);
    assert.match(readme, /## Scripts/);
    assert.match(readme, /`GET \/home`/);
    assert.match(readme, /`src\/repositories\/InMemoryUserRepository\.js`/);
    assert.match(readme, /Aucune feature de validation n'est active/);

    for (const absent of [
      "## Outils",
      "## Base de données",
      "SMTP_HOST",
      "MONGODB_URI",
      "DB_HOST",
      "`POST /api/upload`",
      "`POST /api/mail/example`",
      "`GET /api-docs`",
      "`npm run lint`",
      "`npm run pm2:start`",
      "`Dockerfile`",
      "workflows/ci.yml",
      "`npm run db:migrate`",
      "`npm run db:seed`",
      "zod",
      "express-validator",
      "PostgreSQL",
      "Mongoose",
      "Sequelize",
      "src/db/",
      "src/middlewares/userValidation.js",
      "src/routes/upload.js",
      "ecosystem.config.cjs",
    ]) {
      assert.ok(!readme.includes(absent), `Le README ne doit pas mentionner "${absent}".`);
    }
    assert.ok(!/<!--\s*@(?:feature|not-feature|template|structure)/.test(readme));
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le README du template api ne mentionne pas les pages web", async () => {
  const { base, readme } = await generateReadmeProject("api", { template: "api" });
  try {
    assert.match(readme, /`GET \/api\/health`/);
    assert.match(readme, /`src\/routes\/api\.js`/);
    assert.match(readme, /└── api\.js/);

    for (const absent of [
      "`GET /`",
      "`GET /home`",
      "src/routes/web.js",
      "src/views/",
      "HomeController",
      "public/",
      "web.test.js",
    ]) {
      assert.ok(!readme.includes(absent), `Le README api ne doit pas mentionner "${absent}".`);
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le README décrit uniquement les outils choisis", async () => {
  const selected = ["eslint-prettier", "upload", "mail", "swagger", "pm2", "docker", "ci"];
  const { base, readme } = await generateReadmeProject("outils", {
    template: "api",
    features: selected,
  });
  try {
    assert.match(readme, /## Outils/);
    for (const expected of [
      "`npm run lint`",
      "`POST /api/upload`",
      "`POST /api/mail/example`",
      "`GET /api-docs`",
      "`npm run pm2:start`",
      "`Dockerfile`",
      "workflows/ci.yml",
      "SMTP_HOST",
      "ecosystem.config.cjs",
      ".github/",
    ]) {
      assert.ok(readme.includes(expected), `Le README doit mentionner "${expected}".`);
    }
    for (const absent of [
      "## Base de données",
      "DB_HOST",
      "MONGODB_URI",
      "Une feature de validation est active",
      "`npm run db:migrate`",
    ]) {
      assert.ok(!readme.includes(absent), `Le README ne doit pas mentionner "${absent}".`);
    }

    const partial = await generateReadmeProject("upload-seul", { features: ["upload"] });
    try {
      assert.match(partial.readme, /`POST \/api\/upload`/);
      for (const absent of [
        "`POST /api/mail/example`",
        "`GET /api-docs`",
        "`npm run lint`",
        "`npm run pm2:start`",
        "`Dockerfile`",
        "workflows/ci.yml",
        "SMTP_HOST",
      ]) {
        assert.ok(
          !partial.readme.includes(absent),
          `Le README upload seul ne doit pas mentionner "${absent}".`
        );
      }
    } finally {
      fs.rmSync(partial.base, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le README décrit uniquement la base de données et la validation choisies", async () => {
  const pg = await generateReadmeProject("pg", {
    features: ["postgres", "zod"],
  });
  try {
    assert.match(pg.readme, /## Base de données/);
    assert.match(pg.readme, /DB_HOST/);
    assert.match(pg.readme, /`npm run db:migrate`/);
    assert.match(pg.readme, /Une feature de validation est active/);
    assert.match(pg.readme, /db\//);
    assert.match(pg.readme, /migrate\.js/);
    for (const absent of [
      "MONGODB_URI",
      "Sequelize",
      "Umzug",
      "dialect.js",
      "express-validator",
      "Aucune feature de validation",
      "Par défaut, les utilisateurs sont stockés en mémoire",
    ]) {
      assert.ok(!pg.readme.includes(absent), `Le README postgres ne doit pas mentionner "${absent}".`);
    }
  } finally {
    fs.rmSync(pg.base, { recursive: true, force: true });
  }

  const mongo = await generateReadmeProject("mongo", {
    template: "api",
    features: ["mongoose", "express-validator"],
  });
  try {
    assert.match(mongo.readme, /MONGODB_URI/);
    assert.match(mongo.readme, /Avec MongoDB, aucune migration n'est nécessaire/);
    assert.match(mongo.readme, /Une feature de validation est active/);
    assert.ok(!mongo.readme.includes("Aucune feature de validation"));
    for (const absent of [
      "DB_HOST",
      "`npm run db:migrate`",
      "Sequelize",
      "migrate.js",
      "zod",
      "Par défaut, les utilisateurs sont stockés en mémoire",
    ]) {
      assert.ok(
        !mongo.readme.includes(absent),
        `Le README mongoose ne doit pas mentionner "${absent}".`
      );
    }
  } finally {
    fs.rmSync(mongo.base, { recursive: true, force: true });
  }

  const sequelize = await generateReadmeProject("sequelize", {
    features: ["sequelize"],
    featureOptions: { sequelize: { dialect: "mysql" } },
  });
  try {
    assert.match(sequelize.readme, /Avec Sequelize, le dialecte/);
    assert.match(sequelize.readme, /Umzug/);
    assert.match(sequelize.readme, /src\/db\/migrations\//);
    assert.match(sequelize.readme, /DB_HOST/);
    assert.ok(!sequelize.readme.includes("MONGODB_URI"));
  } finally {
    fs.rmSync(sequelize.base, { recursive: true, force: true });
  }
});

test("la structure du README correspond aux fichiers réellement générés", async () => {
  const { base, readme } = await generateReadmeProject("structure", {
    features: ["postgres", "swagger", "docker", "ci"],
  });
  try {
    for (const expected of [
      "docker-compose.yml",
      "SqlUserRepository.js",
      "migrate.js",
      "swagger.js",
      "docs/",
      "db/",
      "Dockerfile",
      ".github/",
      "ci.yml",
    ]) {
      assert.ok(readme.includes(expected), `La structure doit contenir "${expected}".`);
    }
    assert.ok(!readme.includes("upload.test.js"));
    assert.ok(!readme.includes("mailService.js"));
    assert.ok(!readme.includes("eslint.config.js"));
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("le README généré passe Prettier quand eslint-prettier est choisi", async () => {
  const combos = [
    { name: "web", template: "web", features: ["eslint-prettier"] },
    {
      name: "complet",
      template: "web",
      features: [
        "sequelize",
        "express-validator",
        "eslint-prettier",
        "upload",
        "mail",
        "swagger",
        "pm2",
        "docker",
        "ci",
      ],
    },
    {
      name: "api",
      template: "api",
      features: ["mongoose", "zod", "eslint-prettier", "upload", "mail"],
    },
  ];

  for (const combo of combos) {
    const { base, targetDir } = await generateReadmeProject(combo.name, {
      template: combo.template,
      features: combo.features,
      featureOptions: { sequelize: { dialect: "postgres" } },
    });
    try {
      const check = spawnSync(process.execPath, [prettierBin, "--check", "README.md"], {
        cwd: targetDir,
        encoding: "utf-8",
        timeout: 60000,
      });
      assert.equal(check.status, 0, `${combo.name}\n${check.stdout}\n${check.stderr}`);
    } finally {
      fs.rmSync(base, { recursive: true, force: true });
    }
  }
});
