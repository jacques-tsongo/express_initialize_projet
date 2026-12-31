import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  cancel,
  intro,
  isCancel,
  multiselect,
  note,
  outro,
  select,
  spinner,
  text,
} from "@clack/prompts";
import { validateProjectName, validateTargetDir } from "./validator.js";
import { generateProject, loadFeatures } from "./generator.js";

const TEMPLATES = new Set(["web", "api"]);
const PACKAGE_MANAGERS = new Set(["npm", "pnpm", "yarn"]);
const DATABASE_GROUPS = new Set(["database", "db", "base-de-donnees"]);
const VALIDATOR_GROUPS = new Set(["validator", "validation"]);
const TOOL_GROUPS = new Set(["tools", "tool", "outils", "outil"]);

const CLI_OPTIONS = {
  help: { type: "boolean", short: "h" },
  version: { type: "boolean", short: "v" },
  yes: { type: "boolean", short: "y" },
  template: { type: "string" },
  db: { type: "string" },
  dialect: { type: "string" },
  validator: { type: "string" },
  tools: { type: "string" },
  pm: { type: "string" },
  install: { type: "boolean", default: true },
  git: { type: "boolean", default: true },
};

function printHelp() {
  console.log(`
create-new-project-express - Générateur de projet Express + EJS

Usage:
  npm create new-project-express <nom-du-projet>
  npx create-new-project-express <nom-du-projet>

Options:
  -h, --help                 Affiche cette aide
  -v, --version              Affiche la version
  -y, --yes                  Utilise les valeurs par défaut sans poser de question
      --template <web|api>   Type de projet : web (EJS) ou api (API seule)
      --db <x>               Feature de base de données (none pour aucune)
      --dialect <x>          Dialecte Sequelize : postgres ou mysql (défaut : postgres)
      --validator <x>        Feature de validation (none pour aucune)
      --tools <a,b>          Features d'outils à ajouter, séparées par des virgules
      --no-install           N'installe pas les dépendances
      --no-git               N'initialise pas de dépôt Git
      --pm <npm|pnpm|yarn>   Gestionnaire de paquets à utiliser
`);
}

function getVersion() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const pkgPath = path.resolve(__dirname, "..", "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  return pkg.version;
}

export function parseCliArgs(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options: CLI_OPTIONS,
      allowPositionals: true,
      allowNegative: true,
      strict: true,
    });
  } catch (error) {
    if (error.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION") {
      const match = error.message.match(/'(-[^']+)'/);
      const option = match ? match[1] : "inconnue";
      throw new Error(`Option inconnue : ${option}. Utilisez --help pour afficher les options.`);
    }
    if (error.code === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE") {
      throw new Error(`Valeur d'option invalide ou manquante. Utilisez --help pour afficher les options.`);
    }
    throw error;
  }

  const { values, positionals } = parsed;
  if (positionals.length > 1) {
    throw new Error(
      `Un seul argument positionnel (nom du projet) est accepté, reçu : ${positionals.join(", ")}.`
    );
  }

  return {
<<<<<<< HEAD
    ...values,
    projectName: positionals[0],
=======
    help: flags.has("-h") || flags.has("--help"),
    version: flags.has("-v") || flags.has("--version"),
    projectName: positional.join(" ") || undefined,
>>>>>>> origin/main
  };
}

export function detectPackageManager(userAgent = process.env.npm_config_user_agent) {
  if (typeof userAgent === "string" && userAgent.trim()) {
    const name = userAgent.trim().split(/\s+/)[0].split("/")[0];
    if (PACKAGE_MANAGERS.has(name)) {
      return name;
    }
  }
  return "npm";
}

function validateTemplateOption(value) {
  if (value === undefined) {
    return undefined;
  }
  if (!TEMPLATES.has(value)) {
    throw new Error(`Option --template invalide : "${value}". Valeurs acceptées : web, api.`);
  }
  return value;
}

export function resolvePackageManager(pmOption, userAgent = process.env.npm_config_user_agent) {
  if (pmOption === undefined) {
    return detectPackageManager(userAgent);
  }
  if (!PACKAGE_MANAGERS.has(pmOption)) {
    throw new Error(`Option --pm invalide : "${pmOption}". Valeurs acceptées : npm, pnpm, yarn.`);
  }
  return pmOption;
}

function isNoneValue(value) {
  return value === undefined || value === null || ["", "none", "aucune"].includes(value.trim().toLowerCase());
}

function featuresInGroups(registry, groups) {
  return [...registry.values()].filter((feature) => groups.has(feature.group));
}

function validateSingleFeatureOption(value, optionName, features, groupLabel) {
  if (isNoneValue(value)) {
    return null;
  }
  const feature = features.find((item) => item.id === value);
  if (!feature) {
    const available = features.map((item) => item.id).join(", ") || "aucune";
    throw new Error(
      `Option ${optionName} : ${groupLabel} inconnue "${value}". Valeurs disponibles : ${available}.`
    );
  }
  return feature.id;
}

function validateToolsOption(value, toolFeatures) {
  if (value === undefined) {
    return undefined;
  }
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0 || parts.every((part) => isNoneValue(part))) {
    return [];
  }
  const ids = [];
  for (const part of parts) {
    if (isNoneValue(part)) {
      throw new Error(`Option --tools : valeur invalide "${part}".`);
    }
    if (!toolFeatures.some((feature) => feature.id === part)) {
      const available = toolFeatures.map((feature) => feature.id).join(", ") || "aucune";
      throw new Error(
        `Option --tools : outil inconnu "${part}". Outils disponibles : ${available}.`
      );
    }
    if (!ids.includes(part)) {
      ids.push(part);
    }
  }
  return ids;
}

async function ask(promptPromise) {
  const value = await promptPromise;
  if (isCancel(value)) {
    cancel("Génération annulée. Aucun fichier n'a été créé.");
    return { cancelled: true };
  }
  return { value };
}

function runCommand(command, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "ignore",
      shell: process.platform === "win32",
    });
    child.on("error", (error) => resolve({ ok: false, error }));
    child.on("close", (code) => resolve({ ok: code === 0, code }));
  });
}

function createProgress(interactive) {
  if (!interactive) {
    return {
      start(message) {
        console.log(message);
      },
      stop(message) {
        if (message) {
          console.log(message);
        }
      },
      error(message) {
        if (message) {
          console.error(message);
        }
      },
    };
  }
  const indicator = spinner();
  return {
    start(message) {
      indicator.start(message);
    },
    stop(message) {
      indicator.stop(message);
    },
    error(message) {
      indicator.error(message);
    },
  };
}

function packageManagerCommand(pm) {
  return process.platform === "win32" ? `${pm}.cmd` : pm;
}

export async function run(argv) {
  const values = parseCliArgs(argv);

  if (values.help) {
    printHelp();
    return;
  }

  if (values.version) {
    console.log(getVersion());
    return;
  }

<<<<<<< HEAD
  const templateOption = validateTemplateOption(values.template);
  const pmOption = values.pm === undefined ? undefined : resolvePackageManager(values.pm);

  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);

  if (!values.yes && !interactive) {
    if (!values.projectName) {
      throw new Error(
        "Le nom du projet est requis en mode non interactif. Utilisez --yes et fournissez un nom."
      );
    }
    throw new Error(
      "Terminal interactif requis : relancez la commande dans un terminal ou utilisez --yes avec les options."
    );
  }

  if (values.yes && !values.projectName) {
    throw new Error("Le nom du projet est requis avec --yes.");
  }

  const registry = await loadFeatures();
  const dbFeatures = featuresInGroups(registry, DATABASE_GROUPS);
  const validatorFeatures = featuresInGroups(registry, VALIDATOR_GROUPS);
  const toolFeatures = featuresInGroups(registry, TOOL_GROUPS);

  let dbId =
    values.db === undefined
      ? undefined
      : validateSingleFeatureOption(values.db, "--db", dbFeatures, "base de données");
  let validatorId =
    values.validator === undefined
      ? undefined
      : validateSingleFeatureOption(
          values.validator,
          "--validator",
          validatorFeatures,
          "validation"
        );
  let toolIds = validateToolsOption(values.tools, toolFeatures);
  let template = templateOption;
  let projectName = values.projectName;

  if (!values.yes) {
    intro("create-new-project-express");

    if (!projectName) {
      const answer = await ask(
        text({
          message: "Nom du projet :",
          placeholder: "mon-projet",
          validate: (value) => {
            const check = validateProjectName(value);
            return check.valid ? undefined : check.message;
          },
        })
      );
      if (answer.cancelled) {
        return;
      }
      projectName = answer.value;
    }
=======
  if (!projectName) {
    printHelp();
    throw new Error("Le nom du projet est requis.");
>>>>>>> origin/main
  }

  const nameCheck = validateProjectName(projectName);
  if (!nameCheck.valid) {
    throw new Error(nameCheck.message);
  }
  const targetDir = path.resolve(process.cwd(), nameCheck.name);
  const dirCheck = validateTargetDir(targetDir);
  if (!dirCheck.valid) {
    throw new Error(dirCheck.message);
  }

  if (values.yes) {
    if (template === undefined) {
      template = "web";
    }
    if (dbId === undefined) {
      dbId = null;
    }
    if (validatorId === undefined) {
      validatorId = null;
    }
    if (toolIds === undefined) {
      toolIds = [];
    }
  } else {
    if (template === undefined) {
      const answer = await ask(
        select({
          message: "Type de projet :",
          options: [
            { value: "web", label: "Web avec EJS" },
            { value: "api", label: "API seule" },
          ],
          initialValue: "web",
        })
      );
      if (answer.cancelled) {
        return;
      }
      template = answer.value;
    }

    if (dbId === undefined) {
      if (dbFeatures.length > 0) {
        const answer = await ask(
          select({
            message: "Base de données :",
            options: [
              { value: "none", label: "Aucune" },
              ...dbFeatures.map((feature) => ({ value: feature.id, label: feature.label })),
            ],
            initialValue: "none",
          })
        );
        if (answer.cancelled) {
          return;
        }
        dbId = answer.value === "none" ? null : answer.value;
      } else {
        dbId = null;
      }
    }

    if (validatorId === undefined) {
      if (validatorFeatures.length > 0) {
        const answer = await ask(
          select({
            message: "Validation :",
            options: [
              { value: "none", label: "Aucune" },
              ...validatorFeatures.map((feature) => ({
                value: feature.id,
                label: feature.label,
              })),
            ],
            initialValue: "none",
          })
        );
        if (answer.cancelled) {
          return;
        }
        validatorId = answer.value === "none" ? null : answer.value;
      } else {
        validatorId = null;
      }
    }

    if (toolIds === undefined) {
      if (toolFeatures.length > 0) {
        const answer = await ask(
          multiselect({
            message: "Outils :",
            options: toolFeatures.map((feature) => ({
              value: feature.id,
              label: feature.label,
            })),
            required: false,
          })
        );
        if (answer.cancelled) {
          return;
        }
        toolIds = answer.value;
      } else {
        toolIds = [];
      }
    }
  }

  const selectedFeatures = [];
  for (const id of [dbId, validatorId, ...toolIds]) {
    if (id && !selectedFeatures.includes(id)) {
      selectedFeatures.push(id);
    }
  }

  const featureOptions = {};
  const selectedDbFeature = dbId ? registry.get(dbId) : null;
  const dialectOption = selectedDbFeature?.option;
  if (values.dialect !== undefined && !dialectOption) {
    throw new Error("Option --dialect utilisable uniquement avec --db sequelize.");
  }
  if (dialectOption) {
    const allowedValues = dialectOption.choices.map((choice) => choice.value);
    let dialect = values.dialect;
    if (dialect !== undefined) {
      if (!allowedValues.includes(dialect)) {
        throw new Error(
          `Option --dialect invalide : "${dialect}". Valeurs acceptées : ${allowedValues.join(", ")}.`
        );
      }
    } else if (!values.yes) {
      const answer = await ask(
        select({
          message: dialectOption.question,
          options: dialectOption.choices.map((choice) => ({
            value: choice.value,
            label: choice.label,
          })),
          initialValue: dialectOption.defaultValue,
        })
      );
      if (answer.cancelled) {
        return;
      }
      dialect = answer.value;
    } else {
      dialect = dialectOption.defaultValue;
    }
    featureOptions[selectedDbFeature.id] = { [dialectOption.key]: dialect };
  }

  const pm = pmOption ?? detectPackageManager();
  const relative = path.relative(process.cwd(), targetDir) || ".";

  const generationSpinner = createProgress(interactive);
  generationSpinner.start(`Création du projet "${nameCheck.packageName}" dans ${targetDir}...`);
  try {
    await generateProject({
      projectName: nameCheck.name,
      packageName: nameCheck.packageName,
      targetDir,
      template,
      features: selectedFeatures,
      featureOptions,
    });
  } catch (error) {
    generationSpinner.error("Échec de la génération du projet.");
    throw error;
  }
  generationSpinner.stop(`Projet créé dans ${targetDir}.`);

  if (values.install) {
    const installSpinner = createProgress(interactive);
    installSpinner.start(`Installation des dépendances avec ${pm}...`);
    const result = await runCommand(packageManagerCommand(pm), ["install"], targetDir);
    if (!result.ok) {
      installSpinner.error(`Échec de l'installation avec ${pm}.`);
      throw new Error(
        `L'installation des dépendances a échoué. Le projet a été conservé dans "${targetDir}".\nRelancez :\n  cd ${relative}\n  ${pm} install`
      );
    }
    installSpinner.stop(`Dépendances installées avec ${pm}.`);
  }

  if (values.git) {
    const gitSpinner = createProgress(interactive);
    gitSpinner.start("Initialisation du dépôt Git...");
    const result = await runCommand("git", ["init"], targetDir);
    if (!result.ok) {
      gitSpinner.error("Échec de l'initialisation du dépôt Git.");
    } else {
      gitSpinner.stop("Dépôt Git initialisé.");
    }
  }

  const steps = values.install
    ? `cd ${relative}\n${pm} run dev`
    : `cd ${relative}\n${pm} install\n${pm} run dev`;

  if (interactive) {
    note(steps, "Prochaines étapes");
    outro("Projet prêt.");
  } else {
    console.log("\nProjet créé avec succès.\n");
    console.log("Prochaines étapes :");
    console.log(`  cd ${relative}`);
    if (!values.install) {
      console.log(`  ${pm} install`);
    }
    console.log(`  ${pm} run dev`);
    console.log("\nPuis ouvrez http://localhost:3000 dans votre navigateur.");
  }
}
