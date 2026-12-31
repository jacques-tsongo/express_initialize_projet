import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import supertest from "supertest";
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

test("la feature upload ajoute une route Multer limitée et filtrée avec erreurs JSON", async () => {
  const { base, targetDir, result } = await generateToolProject(["upload"]);
  try {
    assert.deepEqual(result.features, ["upload"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.multer, "^2.5.0");

    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    assert.doesNotMatch(appContent, /@inject:/);
    assert.match(appContent, /import uploadRoutes from "\.\/routes\/upload\.js";/);
    assert.match(appContent, /app\.use\("\/api", uploadRoutes\);/);

    const uploadContent = fs.readFileSync(
      path.join(targetDir, "src", "routes", "upload.js"),
      "utf-8"
    );
    assert.match(uploadContent, /multer\.memoryStorage\(\)/);
    assert.match(uploadContent, /fileSize:\s*MAX_UPLOAD_SIZE/);
    assert.match(uploadContent, /fileFilter\(/);
    assert.match(uploadContent, /ALLOWED_MIME_TYPES\.has\(file\.mimetype\)/);
    assert.match(uploadContent, /status\(413\)/);
    assert.match(uploadContent, /status\(400\)/);
    assert.ok(fs.existsSync(path.join(targetDir, "test", "upload.test.js")));

    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);
    const request = supertest(app);

    const accepted = await request
      .post("/api/upload")
      .attach("file", Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
        filename: "image.png",
        contentType: "image/png",
      });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.success, true);
    assert.equal(accepted.body.data.filename, "image.png");
    assert.equal(accepted.body.data.size, 4);

    const rejectedType = await request
      .post("/api/upload")
      .attach("file", Buffer.from("texte"), { filename: "note.txt", contentType: "text/plain" });
    assert.equal(rejectedType.status, 400);
    assert.equal(rejectedType.body.success, false);
    assert.equal(rejectedType.body.code, "UNSUPPORTED_FILE_TYPE");

    const rejectedSize = await request
      .post("/api/upload")
      .attach("file", Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: "grand.png",
        contentType: "image/png",
      });
    assert.equal(rejectedSize.status, 413);
    assert.equal(rejectedSize.body.success, false);
    assert.equal(rejectedSize.body.code, "LIMIT_FILE_SIZE");

    const missing = await request.post("/api/upload");
    assert.equal(missing.status, 400);
    assert.equal(missing.body.code, "FILE_REQUIRED");

    const generatedTest = spawnSync(process.execPath, ["--test", "test/upload.test.js"], {
      cwd: targetDir,
      encoding: "utf-8",
      timeout: 60000,
      env: { ...process.env, NODE_ENV: "test" },
    });
    assert.equal(generatedTest.status, 0, `${generatedTest.stdout}\n${generatedTest.stderr}`);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature mail ajoute le service Nodemailer et un exemple d'envoi testable", async () => {
  const { base, targetDir, result } = await generateToolProject(["mail"]);
  try {
    assert.deepEqual(result.features, ["mail"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies.nodemailer, "^11.4.1");

    const envExample = fs.readFileSync(path.join(targetDir, ".env.example"), "utf-8");
    assert.match(envExample, /^SMTP_HOST=localhost$/m);
    assert.match(envExample, /^SMTP_PORT=1025$/m);
    assert.match(envExample, /^SMTP_SECURE=false$/m);
    assert.match(envExample, /^MAIL_FROM=no-reply@example\.com$/m);
    assert.equal(envExample, fs.readFileSync(path.join(targetDir, ".env"), "utf-8"));

    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    assert.doesNotMatch(appContent, /@inject:/);
    assert.match(appContent, /import mailRoutes from "\.\/routes\/mail\.js";/);
    assert.match(appContent, /app\.use\("\/api", mailRoutes\);/);

    const serviceContent = fs.readFileSync(
      path.join(targetDir, "src", "services", "mailService.js"),
      "utf-8"
    );
    assert.match(serviceContent, /nodemailer\.createTransport\(/);
    assert.match(serviceContent, /export function createMailService\(/);
    assert.match(serviceContent, /export function getMailConfig\(/);
    assert.ok(fs.existsSync(path.join(targetDir, "src", "routes", "mail.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "mail.test.js")));

    const serviceUrl = pathToFileURL(
      path.join(targetDir, "src", "services", "mailService.js")
    ).href;
    const { createMailService, getMailConfig } = await import(serviceUrl);
    const config = getMailConfig({});
    assert.equal(config.host, "localhost");
    assert.equal(config.port, 1025);
    assert.equal(config.secure, false);

    const sentMessages = [];
    const fakeTransport = {
      async sendMail(message) {
        sentMessages.push(message);
        return { messageId: "test-id", accepted: [message.to], rejected: [], response: "250 OK" };
      },
    };
    const service = createMailService({
      transport: fakeTransport,
      config: { from: "Mon Application <no-reply@example.com>" },
    });
    const sent = await service.sendMail({
      to: "alice@example.com",
      subject: "Bienvenue",
      text: "Bonjour Alice",
    });
    assert.equal(sent.messageId, "test-id");
    assert.deepEqual(sent.accepted, ["alice@example.com"]);
    assert.deepEqual(sentMessages[0], {
      from: "Mon Application <no-reply@example.com>",
      to: "alice@example.com",
      subject: "Bienvenue",
      text: "Bonjour Alice",
    });

    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);
    app.set("mailService", service);
    const request = supertest(app);

    const response = await request
      .post("/api/mail/example")
      .send({ to: "bob@example.com", subject: "Exemple", text: "Contenu" });
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.messageId, "test-id");
    assert.equal(sentMessages[1].to, "bob@example.com");

    const invalid = await request.post("/api/mail/example").send({ to: "bob@example.com" });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.success, false);

    const generatedTest = spawnSync(process.execPath, ["--test", "test/mail.test.js"], {
      cwd: targetDir,
      encoding: "utf-8",
      timeout: 60000,
      env: { ...process.env, NODE_ENV: "test" },
    });
    assert.equal(generatedTest.status, 0, `${generatedTest.stdout}\n${generatedTest.stderr}`);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature swagger documente exactement les routes API existantes sur /api-docs", async () => {
  const { base, targetDir, result } = await generateToolProject(["swagger", "upload", "mail"]);
  try {
    assert.deepEqual([...result.features].sort(), ["mail", "swagger", "upload"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies["swagger-ui-express"], "^5.0.1");

    const appContent = fs.readFileSync(path.join(targetDir, "src", "app.js"), "utf-8");
    assert.doesNotMatch(appContent, /@inject:/);
    assert.match(
      appContent,
      /import docsRoutes, \{ openApiDocumentHandler \} from "\.\/routes\/docs\.js";/
    );
    assert.match(appContent, /app\.get\("\/api-docs\.json", openApiDocumentHandler\);/);
    assert.match(appContent, /app\.use\("\/api-docs", docsRoutes\);/);

    assert.ok(fs.existsSync(path.join(targetDir, "src", "docs", "swagger.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "src", "routes", "docs.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "swagger.test.js")));

    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);
    const request = supertest(app);

    const expectedPaths = [
      "/api/health",
      "/api/mail/example",
      "/api/upload",
      "/api/users",
      "/api/users/{id}",
    ];
    const expectedMethods = {
      "/api/health": ["get"],
      "/api/mail/example": ["post"],
      "/api/upload": ["post"],
      "/api/users": ["get", "post"],
      "/api/users/{id}": ["delete", "get", "put"],
    };

    for (const endpoint of ["/api-docs/json", "/api-docs/swagger.json", "/api-docs.json"]) {
      const response = await request.get(endpoint);
      assert.equal(response.status, 200);
      assert.equal(response.body.openapi, "3.0.3");
      assert.deepEqual(Object.keys(response.body.paths), expectedPaths);
      for (const expectedPath of expectedPaths) {
        assert.deepEqual(
          Object.keys(response.body.paths[expectedPath]),
          expectedMethods[expectedPath]
        );
      }
      assert.equal(response.body.paths["/"], undefined);
      assert.equal(response.body.paths["/home"], undefined);
    }

    const ui = await request.get("/api-docs");
    assert.equal(ui.status, 200);
    assert.match(ui.headers["content-type"], /text\/html/);
    assert.match(ui.text, /swagger-ui/);

    const generatedTest = spawnSync(process.execPath, ["--test", "test/swagger.test.js"], {
      cwd: targetDir,
      encoding: "utf-8",
      timeout: 60000,
      env: { ...process.env, NODE_ENV: "test" },
    });
    assert.equal(generatedTest.status, 0, `${generatedTest.stdout}\n${generatedTest.stderr}`);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature pm2 ajoute un ecosystem.config.cjs cohérent avec le fichier .env", async () => {
  const { base, targetDir, result } = await generateToolProject(["pm2"]);
  try {
    assert.deepEqual(result.features, ["pm2"]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.devDependencies.pm2, "^7.1.4");
    assert.equal(pkg.scripts["pm2:start"], "pm2 start ecosystem.config.cjs");
    assert.equal(pkg.scripts["pm2:stop"], "pm2 stop ecosystem.config.cjs");
    assert.equal(pkg.scripts["pm2:delete"], "pm2 delete ecosystem.config.cjs");

    const configPath = path.join(targetDir, "ecosystem.config.cjs");
    assert.ok(fs.existsSync(configPath));
    const configContent = fs.readFileSync(configPath, "utf-8");
    assert.match(configContent, /\.env/);
    assert.match(configContent, /require\("dotenv"\)/);
    assert.match(configContent, /script:\s*"src\/server\.js"/);
    assert.ok(fs.existsSync(path.join(targetDir, "test", "pm2.test.js")));

    fs.writeFileSync(
      path.join(targetDir, ".env"),
      [
        "APP_NAME=Mon API PM2",
        "NODE_ENV=production",
        "PORT=4321",
        "CORS_ORIGINS=http://localhost:4321",
        "CUSTOM_VAR=hello",
        "",
      ].join("\n")
    );

    const runConfig = spawnSync(
      process.execPath,
      [
        "-e",
        "const config = require('./ecosystem.config.cjs'); process.stdout.write(JSON.stringify(config));",
      ],
      { cwd: targetDir, encoding: "utf-8", timeout: 30000 }
    );
    assert.equal(runConfig.status, 0, runConfig.stderr);
    const config = JSON.parse(runConfig.stdout);
    assert.equal(config.apps.length, 1);
    const appConfig = config.apps[0];
    assert.equal(appConfig.name, "mon-api-pm2");
    assert.equal(appConfig.script, "src/server.js");
    assert.equal(path.resolve(appConfig.cwd), path.resolve(targetDir));
    assert.equal(appConfig.env.NODE_ENV, "production");
    assert.equal(appConfig.env.PORT, "4321");
    assert.equal(appConfig.env.APP_NAME, "Mon API PM2");
    assert.equal(appConfig.env.CUSTOM_VAR, "hello");

    const generatedTest = spawnSync(process.execPath, ["--test", "test/pm2.test.js"], {
      cwd: targetDir,
      encoding: "utf-8",
      timeout: 60000,
      env: { ...process.env, NODE_ENV: "test" },
    });
    assert.equal(generatedTest.status, 0, `${generatedTest.stdout}\n${generatedTest.stderr}`);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature docker ajoute un Dockerfile non-root et un .dockerignore", async () => {
  const { base, targetDir, result } = await generateToolProject(["docker"]);
  try {
    assert.deepEqual(result.features, ["docker"]);

    const dockerfilePath = path.join(targetDir, "Dockerfile");
    const dockerignorePath = path.join(targetDir, ".dockerignore");
    assert.ok(fs.existsSync(dockerfilePath));
    assert.ok(fs.existsSync(dockerignorePath));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "docker.test.js")));

    const dockerfile = fs.readFileSync(dockerfilePath, "utf-8");
    assert.match(dockerfile, /^FROM node:22-alpine$/m);
    assert.match(dockerfile, /^WORKDIR \/app$/m);
    assert.match(dockerfile, /^COPY --chown=node:node package\*\.json \.\/$/m);
    assert.match(dockerfile, /npm ci --omit=dev/);
    assert.match(dockerfile, /^COPY --chown=node:node \. \.$/m);
    assert.match(dockerfile, /^USER node$/m);
    assert.doesNotMatch(dockerfile, /^USER root$/m);
    assert.match(dockerfile, /^EXPOSE 3000$/m);
    assert.match(dockerfile, /^CMD \["node", "src\/server\.js"\]$/m);

    const dockerignore = fs.readFileSync(dockerignorePath, "utf-8");
    const ignored = dockerignore
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    for (const entry of ["node_modules/", ".git/", ".env", "npm-debug.log*", "*.log"]) {
      assert.ok(ignored.includes(entry), `Entrée manquante : ${entry}`);
    }
    assert.ok(!ignored.includes(".env.example"));

    const generatedTest = spawnSync(process.execPath, ["--test", "test/docker.test.js"], {
      cwd: targetDir,
      encoding: "utf-8",
      timeout: 60000,
      env: { ...process.env, NODE_ENV: "test" },
    });
    assert.equal(generatedTest.status, 0, `${generatedTest.stdout}\n${generatedTest.stderr}`);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("la feature ci ajoute un workflow GitHub Actions lançant lint et tests", async () => {
  const { base, targetDir, result } = await generateToolProject(["ci"]);
  try {
    assert.deepEqual(result.features, ["ci"]);

    const workflowPath = path.join(targetDir, ".github", "workflows", "ci.yml");
    assert.ok(fs.existsSync(workflowPath));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "ci.test.js")));

    const workflow = fs.readFileSync(workflowPath, "utf-8");
    assert.match(workflow, /^name: CI$/m);
    assert.match(workflow, /runs-on: ubuntu-latest/);
    assert.match(workflow, /uses: actions\/checkout@v4/);
    assert.match(workflow, /uses: actions\/setup-node@v4/);
    assert.match(workflow, /node-version: 22/);
    assert.match(workflow, /run: npm ci/);
    assert.match(workflow, /if: hashFiles\('eslint\.config\.js'\) != ''/);
    assert.match(workflow, /run: npm run lint/);
    assert.match(workflow, /run: npm test/);

    const generatedTest = spawnSync(process.execPath, ["--test", "test/ci.test.js"], {
      cwd: targetDir,
      encoding: "utf-8",
      timeout: 60000,
      env: { ...process.env, NODE_ENV: "test" },
    });
    assert.equal(generatedTest.status, 0, `${generatedTest.stdout}\n${generatedTest.stderr}`);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
