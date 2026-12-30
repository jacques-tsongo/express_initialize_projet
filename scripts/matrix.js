import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const cliPath = path.join(projectRoot, "bin", "index.js");
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const allTools = ["eslint-prettier", "upload", "mail", "swagger", "pm2", "docker", "ci"];

const SCENARIOS = [
  { id: "web-socle", template: "web" },
  { id: "api-socle", template: "api" },
  {
    id: "web-postgres-zod-outils",
    template: "web",
    db: "postgres",
    validator: "zod",
    tools: allTools,
  },
  {
    id: "api-mysql-express-validator-outils",
    template: "api",
    db: "mysql",
    validator: "express-validator",
    tools: allTools,
  },
  {
    id: "web-mongoose-zod",
    template: "web",
    db: "mongoose",
    validator: "zod",
    tools: ["eslint-prettier"],
  },
  {
    id: "api-sequelize-postgres-express-validator",
    template: "api",
    db: "sequelize",
    dialect: "postgres",
    validator: "express-validator",
    tools: ["eslint-prettier", "swagger"],
  },
  {
    id: "web-sequelize-mysql-zod",
    template: "web",
    db: "sequelize",
    dialect: "mysql",
    validator: "zod",
    tools: ["eslint-prettier"],
  },
];

function printHelp() {
  console.log(`Test en matrice du générateur create-new-project-express

Usage :
  npm run test:matrix
  node scripts/matrix.js [options]

Options :
  --list              Affiche les scénarios disponibles
  --only <a,b>        Lance uniquement les scénarios indiqués
  --keep              Conserve les projets générés dans un dossier temporaire
  -h, --help          Affiche cette aide

Variables d'environnement (surcharge de la connexion aux bases) :
  MATRIX_DB_HOST, MATRIX_DB_PORT, MATRIX_DB_USER, MATRIX_DB_PASSWORD, MATRIX_DB_NAME
  MATRIX_POSTGRES_*, MATRIX_MYSQL_*, MATRIX_SEQUELIZE_POSTGRES_*, MATRIX_SEQUELIZE_MYSQL_*
  (mêmes suffixes HOST, PORT, USER, PASSWORD, NAME, prioritaires sur MATRIX_DB_*)
  MATRIX_MONGODB_URI

Les scénarios dont la base de données est injoignable sont ignorés pour les tests et le
démarrage du serveur (génération, installation et lint restent vérifiés).
`);
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function tail(text, maxLength = 1500) {
  const trimmed = (text ?? "").trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  return `...${trimmed.slice(-maxLength)}`;
}

function run(command, args, { cwd, env = process.env, timeout = 300000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32" && command.toLowerCase().endsWith(".cmd"),
    });
    let stdout = "";
    let stderr = "";
    let finished = false;

    child.stdout.on("data", (chunk) => {
      stdout = (stdout + chunk.toString()).slice(-20000);
    });
    child.stderr.on("data", (chunk) => {
      stderr = (stderr + chunk.toString()).slice(-20000);
    });

    const timer = setTimeout(() => {
      if (finished) {
        return;
      }
      finished = true;
      child.kill();
      resolve({
        ok: false,
        code: null,
        stdout,
        stderr: `${stderr}\nDélai dépassé (${timeout} ms).`,
      });
    }, timeout);

    child.on("error", (error) => {
      if (finished) {
        return;
      }
      finished = true;
      clearTimeout(timer);
      resolve({ ok: false, code: null, stdout, stderr: `${stderr}\n${error.message}` });
    });

    child.on("close", (code) => {
      if (finished) {
        return;
      }
      finished = true;
      clearTimeout(timer);
      resolve({ ok: code === 0, code, stdout, stderr });
    });
  });
}

function failureMessage(prefix, result) {
  const code = result.code === null ? "" : ` (code ${result.code})`;
  return `${prefix}${code}\n${tail(`${result.stdout}\n${result.stderr}`)}`;
}

function canConnect(host, port, timeout = 1500) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const done = (reachable) => {
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(timeout);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function stopChild(child) {
  if (!child || child.exitCode !== null) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (child.exitCode === null) {
        if (process.platform === "win32") {
          spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
        } else {
          child.kill("SIGKILL");
        }
      }
    }, 3000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill();
  });
}

async function startAndCheckHealth(projectDir, dbEnv) {
  const port = await getFreePort();
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: projectDir,
    env: { ...process.env, ...dbEnv, NODE_ENV: "test", PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  const collect = (chunk) => {
    output = (output + chunk.toString()).slice(-20000);
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);

  try {
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`le serveur s'est arrêté (code ${child.exitCode})\n${tail(output)}`);
      }
      try {
        const response = await fetch(`http://127.0.0.1:${port}/api/health`);
        if (response.status === 200) {
          const body = await response.json();
          if (body?.success === true && body?.status === "OK") {
            return body;
          }
        }
      } catch {
        // Le serveur n'écoute pas encore.
      }
      await delay(200);
    }
    throw new Error(`/api/health ne répond pas après 60 s\n${tail(output)}`);
  } finally {
    await stopChild(child);
  }
}

function buildDbInfo(scenario) {
  if (!scenario.db) {
    return null;
  }
  if (scenario.db === "mongoose") {
    const uri =
      process.env.MATRIX_MONGOOSE_URI ??
      process.env.MATRIX_MONGODB_URI ??
      "mongodb://app:app@localhost:27017/express_app?authSource=admin";
    let host = "localhost";
    let port = 27017;
    try {
      const parsed = new URL(uri);
      host = parsed.hostname;
      port = Number(parsed.port || 27017);
    } catch {
      return {
        kind: "mongodb",
        label: "MongoDB",
        host,
        port,
        env: { MONGODB_URI: uri },
      };
    }
    return {
      kind: "mongodb",
      label: "MongoDB",
      host,
      port,
      env: { MONGODB_URI: uri },
    };
  }

  const defaultPort =
    scenario.db === "mysql" || scenario.dialect === "mysql" ? 3306 : 5432;
  const prefixes = [];
  if (scenario.db === "sequelize" && scenario.dialect) {
    prefixes.push(`MATRIX_SEQUELIZE_${scenario.dialect.toUpperCase()}_`);
  }
  prefixes.push(`MATRIX_${scenario.db.toUpperCase()}_`, "MATRIX_DB_");
  const pick = (key, fallback) => {
    for (const prefix of prefixes) {
      const value = process.env[`${prefix}${key}`];
      if (value !== undefined && value !== "") {
        return value;
      }
    }
    return fallback;
  };
  const host = pick("HOST", "localhost");
  const port = Number(pick("PORT", defaultPort));
  const user = pick("USER", "app");
  const password = pick("PASSWORD", "app");
  const name = pick("NAME", "express_app");
  const label =
    scenario.db === "sequelize"
      ? `SQL Sequelize (${scenario.dialect ?? "postgres"})`
      : scenario.db === "postgres"
        ? "PostgreSQL"
        : "MySQL";

  return {
    kind: "sql",
    label,
    host,
    port,
    env: {
      DB_HOST: host,
      DB_PORT: String(port),
      DB_USER: user,
      DB_PASSWORD: password,
      DB_NAME: name,
    },
  };
}

async function runStep(report, name, action) {
  const started = Date.now();
  try {
    const detail = await action();
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    report.steps.push({ name, ok: true });
    console.log(`  ${name} : OK (${seconds} s)${detail ? ` - ${detail}` : ""}`);
    return detail;
  } catch (error) {
    report.steps.push({ name, ok: false });
    error.step = name;
    throw error;
  }
}

async function runScenario(scenario, workRoot) {
  const report = { scenario, status: "ok", steps: [], failedStep: null, message: "" };
  console.log(`\n▶ ${scenario.id} (${scenario.template}${scenario.db ? `, ${scenario.db}` : ""}${scenario.dialect ? `:${scenario.dialect}` : ""}${scenario.validator ? `, ${scenario.validator}` : ""}${scenario.tools?.length ? `, outils : ${scenario.tools.join(",")}` : ""})`);

  try {
    const targetDir = path.join(workRoot, scenario.id);
    const cliArgs = [
      cliPath,
      scenario.id,
      "--yes",
      "--template",
      scenario.template,
      "--no-install",
      "--no-git",
    ];
    if (scenario.db) {
      cliArgs.push("--db", scenario.db);
    }
    if (scenario.dialect) {
      cliArgs.push("--dialect", scenario.dialect);
    }
    if (scenario.validator) {
      cliArgs.push("--validator", scenario.validator);
    }
    if (scenario.tools?.length) {
      cliArgs.push("--tools", scenario.tools.join(","));
    }

    await runStep(report, "génération", async () => {
      const result = await run(process.execPath, cliArgs, { cwd: workRoot, timeout: 120000 });
      if (!result.ok) {
        throw new Error(failureMessage("le CLI a échoué", result));
      }
      if (!fs.existsSync(path.join(targetDir, "package.json"))) {
        throw new Error(`le projet n'a pas été créé dans ${targetDir}`);
      }
    });

    const dbInfo = buildDbInfo(scenario);
    let runtimeBlocked = null;
    if (dbInfo && !(await canConnect(dbInfo.host, dbInfo.port))) {
      runtimeBlocked = `${dbInfo.label} injoignable sur ${dbInfo.host}:${dbInfo.port}`;
    }

    const dbEnv = dbInfo ? dbInfo.env : {};
    const commandEnv = { ...process.env, ...dbEnv };

    await runStep(report, "installation", async () => {
      const result = await run(
        npmCommand,
        ["install", "--no-audit", "--no-fund", "--prefer-offline"],
        {
          cwd: targetDir,
          timeout: 420000,
        }
      );
      if (!result.ok) {
        throw new Error(failureMessage("npm install a échoué", result));
      }
    });

    if (scenario.tools?.includes("eslint-prettier")) {
      await runStep(report, "lint", async () => {
        const lint = await run(npmCommand, ["run", "lint"], {
          cwd: targetDir,
          env: commandEnv,
          timeout: 180000,
        });
        if (!lint.ok) {
          throw new Error(failureMessage("npm run lint a échoué", lint));
        }
        const format = await run(npmCommand, ["run", "format:check"], {
          cwd: targetDir,
          env: commandEnv,
          timeout: 180000,
        });
        if (!format.ok) {
          throw new Error(failureMessage("npm run format:check a échoué", format));
        }
      });
    }

    if (runtimeBlocked) {
      report.status = "skip";
      report.message = `${runtimeBlocked} : tests et démarrage du serveur non lancés`;
      console.log(`  IGNORÉ : ${report.message}`);
      return report;
    }

    if (dbInfo?.kind === "sql") {
      await runStep(report, "migration", async () => {
        const result = await run(npmCommand, ["run", "db:migrate"], {
          cwd: targetDir,
          env: commandEnv,
          timeout: 120000,
        });
        if (!result.ok) {
          throw new Error(failureMessage("npm run db:migrate a échoué", result));
        }
      });
    }
    if (dbInfo) {
      await runStep(report, "seed", async () => {
        const result = await run(npmCommand, ["run", "db:seed"], {
          cwd: targetDir,
          env: commandEnv,
          timeout: 120000,
        });
        if (!result.ok) {
          throw new Error(failureMessage("npm run db:seed a échoué", result));
        }
      });
    }

    await runStep(report, "tests", async () => {
      const result = await run(npmCommand, ["test"], {
        cwd: targetDir,
        env: { ...commandEnv, NODE_ENV: "test" },
        timeout: 240000,
      });
      if (!result.ok) {
        throw new Error(failureMessage("npm test a échoué", result));
      }
    });

    await runStep(report, "serveur et /api/health", async () => {
      const body = await startAndCheckHealth(targetDir, dbEnv);
      return `statut ${body.status}`;
    });

    console.log("  RÉUSSI");
    return report;
  } catch (error) {
    report.status = "fail";
    report.failedStep = error.step ?? "inconnu";
    report.message = error.message;
    console.log(`  ÉCHEC (${report.failedStep}) : ${tail(error.message, 2000)}`);
    return report;
  }
}

async function main() {
  const args = process.argv.slice(2);
  let only = null;
  let keep = false;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") {
      printHelp();
      return;
    }
    if (arg === "--list") {
      for (const scenario of SCENARIOS) {
        console.log(scenario.id);
      }
      return;
    }
    if (arg === "--keep") {
      keep = true;
      continue;
    }
    if (arg === "--only") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("Option --only : liste de scénarios manquante.");
      }
      only = value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
      index += 1;
      continue;
    }
    throw new Error(`Option inconnue : ${arg}. Utilisez --help pour afficher les options.`);
  }

  let scenarios = SCENARIOS;
  if (only) {
    const unknown = only.filter((id) => !SCENARIOS.some((scenario) => scenario.id === id));
    if (unknown.length > 0) {
      throw new Error(`Scénario(s) inconnu(s) : ${unknown.join(", ")}.`);
    }
    scenarios = SCENARIOS.filter((scenario) => only.includes(scenario.id));
  }

  const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "matrix-test-"));
  const started = Date.now();
  console.log(
    `Test en matrice : ${scenarios.length} scénario(s), Node.js ${process.version}, ${process.platform}`
  );
  console.log(`Dossier de travail : ${workRoot}`);

  const reports = [];
  try {
    for (const scenario of scenarios) {
      reports.push(await runScenario(scenario, workRoot));
    }
  } finally {
    if (keep) {
      console.log(`\nProjets conservés dans ${workRoot}`);
    } else {
      fs.rmSync(workRoot, { recursive: true, force: true });
    }
  }

  const succeeded = reports.filter((report) => report.status === "ok");
  const failed = reports.filter((report) => report.status === "fail");
  const skipped = reports.filter((report) => report.status === "skip");

  console.log("\nRésumé :");
  for (const report of reports) {
    const label = report.status === "ok" ? "RÉUSSI" : report.status === "skip" ? "IGNORÉ" : "ÉCHEC ";
    const firstLine = report.message ? ` - ${report.message.split("\n")[0]}` : "";
    console.log(`  ${label} ${report.scenario.id}${firstLine}`);
  }
  console.log(
    `\nRéussis : ${succeeded.length} | Échoués : ${failed.length} | Ignorés : ${skipped.length} (${((Date.now() - started) / 1000).toFixed(1)} s)`
  );

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
