import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getTemplateDir(templateName = "default") {
  return path.resolve(__dirname, "..", "templates", templateName);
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

export async function generateProject({
  projectName,
  packageName,
  targetDir,
  templateName = "default",
  templateDir = getTemplateDir(templateName),
}) {
  if (!fs.existsSync(templateDir)) {
    throw new Error(`Template introuvable: ${templateDir}`);
  }

  const existed = fs.existsSync(targetDir);
  if (existed && fs.readdirSync(targetDir).length > 0) {
    throw new Error(`Le dossier cible existe déjà et n'est pas vide: ${targetDir}`);
  }

  fs.mkdirSync(targetDir, { recursive: true });
  try {
    copyTemplate(templateDir, targetDir);
    updatePackageJson(targetDir, packageName);
    createEnvFile(targetDir);
    finalizeGitignore(targetDir);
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

  return { targetDir, projectName, packageName };
}
