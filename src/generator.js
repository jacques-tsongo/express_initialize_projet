import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATES_DIR = path.resolve(__dirname, "..", "templates");

const MARKER_REGEX = /^([ \t]*)\/\/[ \t]*@inject:([A-Za-z0-9_-]+)[ \t]*$/;
const JS_FILE_REGEX = /\.(?:js|mjs|cjs)$/i;
const ENV_KEY_REGEX = /^[A-Za-z_][A-Za-z0-9_]*$/;
const VALID_TEMPLATES = new Set(["web", "api"]);

export function getTemplateDir(templateName = "base") {
  return path.resolve(TEMPLATES_DIR, templateName);
}

export function getBaseDir() {
  return getTemplateDir("base");
}

export function getFeaturesDir() {
  return path.join(TEMPLATES_DIR, "features");
}

function toPosix(relativePath) {
  return relativePath.split(path.sep).join("/");
}

function listFiles(rootDir) {
  if (!fs.existsSync(rootDir)) {
    return [];
  }

  const result = [];
  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const absPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(absPath);
      } else if (entry.isFile()) {
        result.push({
          rel: toPosix(path.relative(rootDir, absPath)),
          abs: absPath,
        });
      }
    }
  }
  walk(rootDir);
  result.sort((a, b) => a.rel.localeCompare(b.rel));
  return result;
}

function copyDirContents(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirContents(srcPath, destPath);
    } else if (entry.isFile()) {
      if (fs.existsSync(destPath)) {
        throw new Error(`Le fichier "${destPath}" existe déjà.`);
      }
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export function copyTemplate(templateDir, targetDir) {
  copyDirContents(templateDir, targetDir);
}

export function updatePackageJson(targetDir, packageName) {
  const pkgPath = path.join(targetDir, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  pkg.name = packageName;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf-8");
}

export function createEnvFile(targetDir) {
  const examplePath = path.join(targetDir, ".env.example");
  const envPath = path.join(targetDir, ".env");

  if (!fs.existsSync(examplePath)) {
    throw new Error("Le fichier .env.example est introuvable dans le template.");
  }
  if (fs.existsSync(envPath)) {
    return;
  }

  fs.copyFileSync(examplePath, envPath);
}

export function finalizeGitignore(targetDir) {
  const gitignorePath = path.join(targetDir, "gitignore");
  const dotGitignorePath = path.join(targetDir, ".gitignore");
  if (fs.existsSync(gitignorePath) && !fs.existsSync(dotGitignorePath)) {
    fs.renameSync(gitignorePath, dotGitignorePath);
  }
}

function ensureString(value, message) {
  if (typeof value !== "string") {
    throw new Error(message);
  }
}

function ensureStringMap(value, field, featureId) {
  if (value === undefined) {
    return {};
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Le champ "${field}" de la feature "${featureId}" doit être un objet.`);
  }
  for (const [key, entry] of Object.entries(value)) {
    ensureString(entry, `La valeur "${key}" de "${field}" dans la feature "${featureId}" doit être une chaîne.`);
  }
  return { ...value };
}

function ensureStringArray(value, field, featureId) {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`Le champ "${field}" de la feature "${featureId}" doit être un tableau de chaînes.`);
  }
  return [...value];
}

function ensureInjectMap(value, featureId) {
  const inject = value ?? {};
  if (typeof inject !== "object" || inject === null || Array.isArray(inject)) {
    throw new Error(`Le champ "inject" de la feature "${featureId}" doit être un objet.`);
  }
  for (const [marker, entry] of Object.entries(inject)) {
    const items = Array.isArray(entry) ? entry : [entry];
    if (items.some((item) => typeof item !== "string")) {
      throw new Error(`Les injections du marqueur "${marker}" de la feature "${featureId}" doivent être des chaînes.`);
    }
  }
  return inject;
}

function normalizeFeatureOption(raw, featureId) {
  if (raw.option === undefined) {
    if (raw.variants !== undefined) {
      throw new Error(`La feature "${featureId}" définit des "variants" sans "option".`);
    }
    return null;
  }

<<<<<<< HEAD
  const option = raw.option;
  if (!option || typeof option !== "object" || Array.isArray(option)) {
    throw new Error(`Le champ "option" de la feature "${featureId}" doit être un objet.`);
  }
  ensureString(option.key, `Le champ "option.key" de la feature "${featureId}" doit être une chaîne.`);
  const key = option.key.trim();
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(key)) {
    throw new Error(`Nom d'option invalide "${key}" pour la feature "${featureId}".`);
  }
  const question =
    typeof option.question === "string" && option.question.trim()
      ? option.question.trim()
      : `Option ${key} :`;
=======
  if (fs.existsSync(targetDir)) {
    throw new Error(`Le dossier cible existe déjà: ${targetDir}`);
  }

  fs.mkdirSync(targetDir, { recursive: true });
  try {
    copyTemplate(templateDir, targetDir);
    updatePackageJson(targetDir, packageName);
    createEnvFile(targetDir);
    finalizeGitignore(targetDir);
  } catch (error) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    throw error;
  }
>>>>>>> origin/main

  if (!Array.isArray(option.choices) || option.choices.length === 0) {
    throw new Error(`Le champ "option.choices" de la feature "${featureId}" doit être un tableau non vide.`);
  }
  const seen = new Set();
  const choices = option.choices.map((choice) => {
    if (!choice || typeof choice !== "object" || Array.isArray(choice)) {
      throw new Error(`Chaque choix de l'option "${key}" de la feature "${featureId}" doit être un objet.`);
    }
    ensureString(choice.value, `Chaque choix de l'option "${key}" de la feature "${featureId}" doit avoir une valeur sous forme de chaîne.`);
    ensureString(choice.label, `Chaque choix de l'option "${key}" de la feature "${featureId}" doit avoir un libellé sous forme de chaîne.`);
    if (seen.has(choice.value)) {
      throw new Error(`Choix dupliqué "${choice.value}" pour l'option "${key}" de la feature "${featureId}".`);
    }
    seen.add(choice.value);
    return { value: choice.value, label: choice.label };
  });
  const defaultValue = option.defaultValue ?? choices[0].value;
  if (!seen.has(defaultValue)) {
    throw new Error(`Valeur par défaut inconnue "${defaultValue}" pour l'option "${key}" de la feature "${featureId}".`);
  }

  if (!raw.variants || typeof raw.variants !== "object" || Array.isArray(raw.variants)) {
    throw new Error(`La feature "${featureId}" doit définir un objet "variants".`);
  }
  const variantKeys = Object.keys(raw.variants);
  for (const value of seen) {
    if (!variantKeys.includes(value)) {
      throw new Error(`La feature "${featureId}" ne définit pas le variant "${value}".`);
    }
  }
  for (const variantKey of variantKeys) {
    if (!seen.has(variantKey)) {
      throw new Error(`La feature "${featureId}" définit un variant inconnu "${variantKey}".`);
    }
  }

  return { key, question, choices, defaultValue };
}

function mergeStringMaps(baseMap, variantMap, field, featureId, variantName) {
  const merged = { ...baseMap };
  for (const [key, value] of Object.entries(variantMap)) {
    if (Object.prototype.hasOwnProperty.call(merged, key) && merged[key] !== value) {
      throw new Error(
        `Conflit de ${field} pour "${key}" entre la feature "${featureId}" et son variant "${variantName}".`
      );
    }
    merged[key] = value;
  }
  return merged;
}

function mergeInjectMaps(baseInject, variantInject) {
  const toArray = (value) => (Array.isArray(value) ? value : [value]);
  const merged = {};
  for (const [marker, value] of Object.entries(baseInject)) {
    merged[marker] = toArray(value);
  }
  for (const [marker, value] of Object.entries(variantInject)) {
    if (merged[marker]) {
      merged[marker] = [...merged[marker], ...toArray(value)];
    } else {
      merged[marker] = toArray(value);
    }
  }
  return merged;
}

function normalizeFeature(raw, dirName, featureOptions = {}) {
  if (!raw || typeof raw !== "object") {
    throw new Error(`La feature "${dirName}" doit exporter un objet.`);
  }
  ensureString(raw.id, `La feature "${dirName}" doit définir un "id" sous forme de chaîne.`);
  const id = raw.id.trim();
  if (!id) {
    throw new Error(`La feature "${dirName}" doit définir un "id" non vide.`);
  }

  const baseInject = ensureInjectMap(raw.inject, id);
  const option = normalizeFeatureOption(raw, id);
  let definition = {
    ...raw,
    inject: baseInject,
    dependencies: ensureStringMap(raw.dependencies, "dependencies", id),
    devDependencies: ensureStringMap(raw.devDependencies, "devDependencies", id),
    scripts: ensureStringMap(raw.scripts, "scripts", id),
    env: ensureStringMap(raw.env, "env", id),
    requires: ensureStringArray(raw.requires, "requires", id),
    conflicts: ensureStringArray(raw.conflicts, "conflicts", id),
  };
  let variant = null;

  if (option) {
    const rawSelection = featureOptions?.[id] ?? {};
    if (typeof rawSelection !== "object" || rawSelection === null || Array.isArray(rawSelection)) {
      throw new Error(`Les options de la feature "${id}" doivent être un objet.`);
    }
    for (const key of Object.keys(rawSelection)) {
      if (key !== option.key) {
        throw new Error(
          `Option inconnue "${key}" pour la feature "${id}" (option attendue : "${option.key}").`
        );
      }
    }
    const choiceValues = option.choices.map((choice) => choice.value);
    const selected = rawSelection[option.key] ?? option.defaultValue;
    if (!choiceValues.includes(selected)) {
      throw new Error(
        `Valeur invalide pour l'option "${option.key}" de la feature "${id}" : "${selected}". Valeurs acceptées : ${choiceValues.join(", ")}.`
      );
    }
    const variantRaw = raw.variants[selected];
    if (!variantRaw || typeof variantRaw !== "object" || Array.isArray(variantRaw)) {
      throw new Error(`Le variant "${selected}" de la feature "${id}" doit être un objet.`);
    }
    variant = selected;
    const variantInject = ensureInjectMap(variantRaw.inject, `${id}:${selected}`);
    definition = {
      ...definition,
      label: typeof variantRaw.label === "string" ? variantRaw.label : definition.label,
      dependencies: mergeStringMaps(
        definition.dependencies,
        ensureStringMap(variantRaw.dependencies, "dependencies", `${id}:${selected}`),
        "dépendance",
        id,
        selected
      ),
      devDependencies: mergeStringMaps(
        definition.devDependencies,
        ensureStringMap(variantRaw.devDependencies, "devDependencies", `${id}:${selected}`),
        "devDependency",
        id,
        selected
      ),
      scripts: mergeStringMaps(
        definition.scripts,
        ensureStringMap(variantRaw.scripts, "scripts", `${id}:${selected}`),
        "script",
        id,
        selected
      ),
      env: mergeStringMaps(
        definition.env,
        ensureStringMap(variantRaw.env, "env", `${id}:${selected}`),
        "variable d'environnement",
        id,
        selected
      ),
      inject: mergeInjectMaps(baseInject, variantInject),
      requires: [
        ...new Set([
          ...definition.requires,
          ...ensureStringArray(variantRaw.requires, "requires", `${id}:${selected}`),
        ]),
      ],
      conflicts: [
        ...new Set([
          ...definition.conflicts,
          ...ensureStringArray(variantRaw.conflicts, "conflicts", `${id}:${selected}`),
        ]),
      ],
    };
  }

  return {
    id,
    label: typeof definition.label === "string" ? definition.label : id,
    group: typeof definition.group === "string" ? definition.group : "general",
    dependencies: definition.dependencies,
    devDependencies: definition.devDependencies,
    scripts: definition.scripts,
    env: definition.env,
    inject: definition.inject,
    requires: definition.requires,
    conflicts: definition.conflicts,
    option,
    variant,
    dir: raw.dir,
  };
}

export async function loadFeatures(featuresDir = getFeaturesDir(), featureOptions = {}) {
  const registry = new Map();
  if (!fs.existsSync(featuresDir)) {
    return registry;
  }

  const entries = fs
    .readdirSync(featuresDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const featureDir = path.join(featuresDir, entry.name);
    const featureFile = path.join(featureDir, "feature.js");
    if (!fs.existsSync(featureFile)) {
      continue;
    }

    const mod = await import(pathToFileURL(featureFile).href);
    const raw = mod.default ?? mod.feature ?? mod;
    const feature = normalizeFeature(raw, entry.name, featureOptions);
    feature.dir = featureDir;

    if (registry.has(feature.id)) {
      throw new Error(`Feature dupliquée : "${feature.id}".`);
    }
    registry.set(feature.id, feature);
  }

  return registry;
}

export function resolveFeatures(selectedIds, registry) {
  if (!Array.isArray(selectedIds)) {
    throw new Error("Le paramètre features doit être un tableau d'identifiants.");
  }

  const resolved = [];
  const visited = new Set();
  const visiting = new Set();

  function add(id, chain) {
    if (visited.has(id)) {
      return;
    }
    if (visiting.has(id)) {
      throw new Error(`Dépendance circulaire entre les features : ${[...chain, id].join(" -> ")}.`);
    }
    const feature = registry.get(id);
    if (!feature) {
      throw new Error(`Feature inconnue : "${id}".`);
    }
    visiting.add(id);
    for (const requiredId of feature.requires) {
      add(requiredId, [...chain, id]);
    }
    visiting.delete(id);
    visited.add(id);
    resolved.push(feature);
  }

  for (const id of selectedIds) {
    ensureString(id, "Chaque identifiant de feature doit être une chaîne.");
    add(id, []);
  }

  for (let i = 0; i < resolved.length; i += 1) {
    for (let j = i + 1; j < resolved.length; j += 1) {
      const first = resolved[i];
      const second = resolved[j];
      if (first.conflicts.includes(second.id) || second.conflicts.includes(first.id)) {
        throw new Error(`Features incompatibles : "${first.id}" et "${second.id}".`);
      }
    }
  }

  return resolved;
}

function mergeMap(target, additions, kind, featureId) {
  for (const [key, value] of Object.entries(additions)) {
    if (Object.prototype.hasOwnProperty.call(target, key) && target[key] !== value) {
      throw new Error(
        `Conflit de ${kind} pour "${key}" : "${target[key]}" et "${value}" (feature "${featureId}").`
      );
    }
    target[key] = value;
  }
}

function parseEnvExample(text) {
  const lines = text.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  const keys = new Map();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separator = line.indexOf("=");
    if (separator <= 0) {
      throw new Error(`Ligne invalide dans .env.example : "${line}".`);
    }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1);
    keys.set(key, { index, value });
  }
  return { lines, keys };
}

function mergeEnv(envData, features) {
  for (const feature of features) {
    for (const [key, rawValue] of Object.entries(feature.env)) {
      if (!ENV_KEY_REGEX.test(key)) {
        throw new Error(`Nom de variable d'environnement invalide "${key}" (feature "${feature.id}").`);
      }
      const value = String(rawValue);
      const existing = envData.keys.get(key);
      if (existing) {
        if (existing.value !== value) {
          throw new Error(
            `Conflit de variable d'environnement pour "${key}" : "${existing.value}" et "${value}" (feature "${feature.id}").`
          );
        }
        continue;
      }
      envData.lines.push(`${key}=${value}`);
      envData.keys.set(key, { index: envData.lines.length - 1, value });
    }
  }
  return envData.lines.length > 0 ? `${envData.lines.join("\n")}\n` : "";
}

function stripMarkers(rel, content, markers) {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const lines = content.split(eol);
  const cleanLines = [];
  let changed = false;

  for (const line of lines) {
    const match = line.match(MARKER_REGEX);
    if (!match) {
      cleanLines.push(line);
      continue;
    }
    const [, indent, marker] = match;
    if (markers.has(marker)) {
      throw new Error(
        `Marqueur @inject:${marker} présent plusieurs fois (${markers.get(marker).rel} et ${rel}).`
      );
    }
    markers.set(marker, { rel, index: cleanLines.length, indent });
    changed = true;
  }

  return changed ? { kind: "js", lines: cleanLines, eol } : null;
}

function applyInjections(files, markers, features) {
  const injections = new Map();

  for (const feature of features) {
    for (const [marker, raw] of Object.entries(feature.inject)) {
      if (!markers.has(marker)) {
        throw new Error(
          `Marqueur d'injection introuvable : @inject:${marker} (feature "${feature.id}").`
        );
      }
      const items = Array.isArray(raw) ? raw : [raw];
      const lines = [];
      for (const item of items) {
        const parts = item.split(/\r?\n/);
        if (parts.length > 0 && parts[parts.length - 1] === "") {
          parts.pop();
        }
        lines.push(...parts);
      }
      if (!injections.has(marker)) {
        injections.set(marker, []);
      }
      injections.get(marker).push(...lines);
    }
  }

  const insertionsByFile = new Map();
  for (const [marker, markerInfo] of markers.entries()) {
    const injectedLines = injections.get(marker);
    if (!injectedLines || injectedLines.length === 0) {
      continue;
    }
    const prefixed = injectedLines.map((line) => (line.length > 0 ? `${markerInfo.indent}${line}` : ""));
    if (!insertionsByFile.has(markerInfo.rel)) {
      insertionsByFile.set(markerInfo.rel, []);
    }
    insertionsByFile.get(markerInfo.rel).push({ index: markerInfo.index, lines: prefixed });
  }

  for (const [rel, insertions] of insertionsByFile.entries()) {
    const entry = files.get(rel);
    if (!entry || !entry.js) {
      throw new Error(`Fichier d'injection introuvable : "${rel}".`);
    }
    insertions.sort((a, b) => b.index - a.index);
    for (const insertion of insertions) {
      entry.js.lines.splice(insertion.index, 0, ...insertion.lines);
    }
  }

  for (const entry of files.values()) {
    if (entry.js) {
      entry.data = Buffer.from(entry.js.lines.join(entry.js.eol), "utf-8");
      delete entry.js;
    }
  }
}

function formatOwner(owner) {
  if (owner.type === "feature") {
    return `la feature "${owner.id}"`;
  }
  if (owner.type === "generator") {
    return "le générateur";
  }
  return "le socle";
}

function collapseBlankLines(lines) {
  const result = [];
  for (const line of lines) {
    if (line.trim() === "" && result.length > 0 && result[result.length - 1].trim() === "") {
      continue;
    }
    result.push(line);
  }
  return result;
}

function transformApiApp(content) {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const alwaysRemoved = new Set([
    'import webRoutes from "./routes/web.js";',
    'app.set("view engine", "ejs");',
    'app.set("views", path.join(__dirname, "views"));',
    'app.use(express.static(path.join(__dirname, "..", "public")));',
    'app.use("/", webRoutes);',
  ]);
  const pathSetup = new Set([
    'import path from "node:path";',
    'import { fileURLToPath } from "node:url";',
    "const __filename = fileURLToPath(import.meta.url);",
    "const __dirname = path.dirname(__filename);",
  ]);

  let lines = content.split(eol).filter((line) => !alwaysRemoved.has(line.trim()));
  const nonSetupLines = lines.filter((line) => !pathSetup.has(line.trim()));
  const usesDirname = nonSetupLines.some((line) => /\b(?:__dirname|__filename)\b/.test(line));
  const usesPath = nonSetupLines.some((line) => /\bpath\./.test(line));

  lines = lines.filter((line) => {
    const trimmed = line.trim();
    if (!pathSetup.has(trimmed)) {
      return true;
    }
    if (trimmed === 'import path from "node:path";') {
      return usesPath || usesDirname;
    }
    return usesDirname;
  });

  return collapseBlankLines(lines).join(eol);
}

function applyApiTemplate(files) {
  for (const [rel, entry] of files.entries()) {
    if (entry.owner.type !== "base") {
      continue;
    }
    const isWebFile =
      rel.startsWith("public/") ||
      rel.startsWith("src/views/") ||
      rel === "src/routes/web.js" ||
      rel === "src/controllers/HomeController.js" ||
      rel === "test/web.test.js";
    if (isWebFile) {
      files.delete(rel);
    }
  }

  const appEntry = files.get("src/app.js");
  if (appEntry) {
    appEntry.data = Buffer.from(transformApiApp(appEntry.data.toString("utf-8")), "utf-8");
  }
}

const README_OPEN_REGEX = /^[ \t]*<!--[ \t]*@(feature|not-feature|template):([^>]*?)[ \t]*-->[ \t]*$/;
const README_CLOSE_REGEX = /^[ \t]*<!--[ \t]*\/@?(?:feature|not-feature|template)(?::[^>]*)?[ \t]*-->[ \t]*$/;
const README_STRUCTURE_REGEX = /^[ \t]*<!--[ \t]*@structure[ \t]*-->[ \t]*$/;

function compareNames(a, b) {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

function buildReadmeTree(paths) {
  const root = { dirs: new Map(), files: [] };
  for (const rel of paths) {
    const parts = rel.split("/");
    let node = root;
    for (let index = 0; index < parts.length - 1; index += 1) {
      const name = parts[index];
      if (!node.dirs.has(name)) {
        node.dirs.set(name, { dirs: new Map(), files: [] });
      }
      node = node.dirs.get(name);
    }
    node.files.push(parts[parts.length - 1]);
  }

  const lines = ["."];
  const renderChildren = (node, prefix) => {
    const entries = [
      ...[...node.dirs.keys()].sort(compareNames).map((name) => ({
        name: `${name}/`,
        dir: node.dirs.get(name),
      })),
      ...[...node.files].sort(compareNames).map((name) => ({ name, dir: null })),
    ];
    entries.forEach((entry, index) => {
      const last = index === entries.length - 1;
      lines.push(`${prefix}${last ? "└── " : "├── "}${entry.name}`);
      if (entry.dir) {
        renderChildren(entry.dir, `${prefix}${last ? "    " : "│   "}`);
      }
    });
  };
  renderChildren(root, "");
  return lines;
}

function evaluateReadmeCondition(kind, spec, featureIds, template) {
  if (kind === "template") {
    return spec.trim() === template;
  }
  const ids = spec
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const anySelected = ids.some((id) => featureIds.has(id));
  return kind === "not-feature" ? !anySelected : anySelected;
}

function renderReadme(content, { featureIds, template, paths }) {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const lines = content.split(eol);
  const output = [];
  const stack = [];

  for (const line of lines) {
    const open = line.match(README_OPEN_REGEX);
    if (open) {
      stack.push(evaluateReadmeCondition(open[1], open[2], featureIds, template));
      continue;
    }
    if (README_CLOSE_REGEX.test(line)) {
      if (stack.length === 0) {
        throw new Error("Bloc conditionnel README fermé sans ouverture.");
      }
      stack.pop();
      continue;
    }
    if (!stack.every(Boolean)) {
      continue;
    }
    if (README_STRUCTURE_REGEX.test(line)) {
      output.push(...buildReadmeTree(paths));
      continue;
    }
    output.push(line);
  }
  if (stack.length > 0) {
    throw new Error("Bloc conditionnel README non fermé.");
  }

  const collapsed = collapseBlankLines(output);
  while (collapsed.length > 0 && collapsed[collapsed.length - 1].trim() === "") {
    collapsed.pop();
  }
  while (collapsed.length > 0 && collapsed[0].trim() === "") {
    collapsed.shift();
  }
  return `${collapsed.join(eol)}${eol}`;
}

function composeProject({ projectName, packageName, targetDir, baseDir, features, template }) {
  if (!fs.existsSync(baseDir)) {
    throw new Error(`Template introuvable: ${baseDir}`);
  }

  const basePackagePath = path.join(baseDir, "package.json");
  if (!fs.existsSync(basePackagePath)) {
    throw new Error("Le fichier package.json est introuvable dans le modèle de base.");
  }
  const basePackageText = fs.readFileSync(basePackagePath, "utf-8");
  let pkg;
  try {
    pkg = JSON.parse(basePackageText);
  } catch (error) {
    throw new Error(`package.json invalide dans le modèle de base : ${error.message}`);
  }

  const envExamplePath = path.join(baseDir, ".env.example");
  if (!fs.existsSync(envExamplePath)) {
    throw new Error("Le fichier .env.example est introuvable dans le modèle de base.");
  }
  const envData = parseEnvExample(fs.readFileSync(envExamplePath, "utf-8"));

  const files = new Map();
  const markers = new Map();

  const baseFiles = listFiles(baseDir);
  const hasDotGitignore = baseFiles.some((file) => file.rel === ".gitignore");
  for (const file of baseFiles) {
    if (file.rel === "package.json" || file.rel === ".env.example") {
      continue;
    }
    const destRel = file.rel === "gitignore" && !hasDotGitignore ? ".gitignore" : file.rel;
    const buffer = fs.readFileSync(file.abs);
    const entry = { owner: { type: "base" }, data: buffer };
    if (JS_FILE_REGEX.test(destRel)) {
      const stripped = stripMarkers(destRel, buffer.toString("utf-8"), markers);
      if (stripped) {
        entry.js = stripped;
      }
    }
    files.set(destRel, entry);
  }

  const addFeatureFiles = (feature, filesDir) => {
    for (const file of listFiles(filesDir)) {
      const existing = files.get(file.rel);
      if (existing) {
        throw new Error(
          `Conflit de fichiers : "${file.rel}" est déjà écrit par ${formatOwner(existing.owner)} ; la feature "${feature.id}" tente de l'écrire aussi.`
        );
      }
      files.set(file.rel, {
        owner: { type: "feature", id: feature.id },
        data: fs.readFileSync(file.abs),
      });
    }
  };

  for (const feature of features) {
    addFeatureFiles(feature, path.join(feature.dir, "files"));
    if (feature.variant) {
      addFeatureFiles(
        feature,
        path.join(feature.dir, "variants", feature.variant, "files")
      );
    }
  }

  for (const reserved of ["package.json", ".env", ".env.example"]) {
    if (files.has(reserved)) {
      throw new Error(
        `Conflit de fichiers : "${reserved}" est déjà écrit par ${formatOwner(files.get(reserved).owner)}.`
      );
    }
  }

  applyInjections(files, markers, features);
  if (template === "api") {
    applyApiTemplate(files);
  }

  const dependencies = { ...(pkg.dependencies ?? {}) };
  const devDependencies = { ...(pkg.devDependencies ?? {}) };
  const scripts = { ...(pkg.scripts ?? {}) };
  for (const feature of features) {
    mergeMap(dependencies, feature.dependencies, "dépendance", feature.id);
    mergeMap(devDependencies, feature.devDependencies, "devDependency", feature.id);
    mergeMap(scripts, feature.scripts, "script", feature.id);
  }
  if (template === "api") {
    delete dependencies.ejs;
  }

  pkg.name = packageName;
  if (Object.keys(dependencies).length > 0) {
    pkg.dependencies = dependencies;
  }
  if (Object.keys(devDependencies).length > 0) {
    pkg.devDependencies = devDependencies;
  }
  if (Object.keys(scripts).length > 0) {
    pkg.scripts = scripts;
  }

  const envText = mergeEnv(envData, features);

  files.set("package.json", {
    owner: { type: "generator" },
    data: Buffer.from(JSON.stringify(pkg, null, 2) + "\n", "utf-8"),
  });
  files.set(".env.example", {
    owner: { type: "generator" },
    data: Buffer.from(envText, "utf-8"),
  });
  files.set(".env", {
    owner: { type: "generator" },
    data: Buffer.from(envText, "utf-8"),
  });

  const readmeEntry = files.get("README.md");
  if (readmeEntry) {
    const rendered = renderReadme(readmeEntry.data.toString("utf-8"), {
      featureIds: new Set(features.map((feature) => feature.id)),
      template,
      paths: [...files.keys()],
    });
    files.set("README.md", {
      owner: readmeEntry.owner,
      data: Buffer.from(rendered, "utf-8"),
    });
  }

  return { files, pkg };
}

export async function generateProject({
  projectName,
  packageName,
  targetDir,
  templateName = "base",
  templateDir,
  featuresDir = getFeaturesDir(),
  features = [],
  featureOptions = {},
  template = "web",
}) {
  if (!VALID_TEMPLATES.has(template)) {
    throw new Error(`Template inconnu : "${template}". Valeurs acceptées : web, api.`);
  }
  const baseDir = templateDir ?? getTemplateDir(templateName);

  const existed = fs.existsSync(targetDir);
  if (existed) {
    const stat = fs.statSync(targetDir);
    if (!stat.isDirectory()) {
      throw new Error(`Le chemin cible existe déjà et n'est pas un dossier: ${targetDir}`);
    }
    if (fs.readdirSync(targetDir).length > 0) {
      throw new Error(`Le dossier cible existe déjà et n'est pas vide: ${targetDir}`);
    }
  }

  if (
    featureOptions === null ||
    typeof featureOptions !== "object" ||
    Array.isArray(featureOptions)
  ) {
    throw new Error("Le paramètre featureOptions doit être un objet.");
  }
  const registry = await loadFeatures(featuresDir, featureOptions);
  const resolvedFeatures = resolveFeatures(features, registry);
  const { files } = composeProject({
    projectName,
    packageName,
    targetDir,
    baseDir,
    features: resolvedFeatures,
    template,
  });

  fs.mkdirSync(targetDir, { recursive: true });
  try {
    for (const [rel, entry] of files.entries()) {
      const destPath = path.join(targetDir, ...rel.split("/"));
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, entry.data);
    }
  } catch (error) {
    if (existed) {
      for (const entry of fs.readdirSync(targetDir)) {
        fs.rmSync(path.join(targetDir, entry), { recursive: true, force: true });
      }
    } else {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
    throw error;
  }

  return {
    targetDir,
    projectName,
    packageName,
    template,
    features: resolvedFeatures.map((feature) => feature.id),
  };
}
