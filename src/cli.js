import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateProjectName, validateTargetDir } from "./validator.js";
import { generateProject } from "./generator.js";

function printHelp() {
  console.log(`
create-express-ejs-generate - Générateur de projet Express + EJS

Usage:
  npm create express-ejs-generate <nom-du-projet>
  npx create-express-ejs-generate <nom-du-projet>

Options:
  -h, --help       Affiche cette aide
  -v, --version    Affiche la version
`);
}

function getVersion() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const pkgPath = path.resolve(__dirname, "..", "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  return pkg.version;
}

function parseArgs(argv) {
  const args = [...argv];
  const flags = new Set();
  const positional = [];
  let endOfOptions = false;

  for (const arg of args) {
    if (endOfOptions) {
      positional.push(arg);
      continue;
    }
    if (arg === "--") {
      endOfOptions = true;
      continue;
    }
    if (arg.startsWith("-")) {
      flags.add(arg);
    } else {
      positional.push(arg);
    }
  }

  return {
    help: flags.has("-h") || flags.has("--help"),
    version: flags.has("-v") || flags.has("--version"),
    projectName: positional[0],
  };
}

export async function run(argv) {
  const { help, version, projectName } = parseArgs(argv);

  if (help) {
    printHelp();
    return;
  }

  if (version) {
    const v = await getVersion();
    console.log(v);
    return;
  }

  if (!projectName) {
    console.error("Erreur: le nom du projet est requis.");
    printHelp();
    process.exit(1);
  }

  const nameCheck = validateProjectName(projectName);
  if (!nameCheck.valid) {
    console.error(`Erreur: ${nameCheck.message}`);
    process.exit(1);
  }

  const targetDir = path.resolve(process.cwd(), nameCheck.name);
  const dirCheck = validateTargetDir(targetDir);
  if (!dirCheck.valid) {
    console.error(`Erreur: ${dirCheck.message}`);
    process.exit(1);
  }

  console.log(`\nCréation du projet "${nameCheck.packageName}" dans ${targetDir} ...\n`);

  await generateProject({
    projectName: nameCheck.name,
    packageName: nameCheck.packageName,
    targetDir,
  });

  const relative = path.relative(process.cwd(), targetDir) || ".";
  console.log("Projet créé avec succès.\n");
  console.log("Prochaines étapes :");
  console.log(`  cd ${relative}`);
  console.log("  npm install");
  console.log("  npm run dev");
  console.log("\nPuis ouvrez http://localhost:3000 dans votre navigateur.");
}
