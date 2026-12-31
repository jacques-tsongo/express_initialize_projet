import fs from "node:fs";
import path from "node:path";

const PROJECT_NAME_REGEX = /^(?:@[a-z0-9~][a-z0-9-._~]*\/)?[a-z0-9~][a-z0-9-._~]*$/;

export function validateProjectName(name) {
  if (!name || typeof name !== "string") {
    return { valid: false, message: "Le nom du projet est requis." };
  }

  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, message: "Le nom du projet est requis." };
  }

  if (trimmed === "." || trimmed === "..") {
    return { valid: false, message: "Le nom du projet est invalide." };
  }

  if (trimmed.includes("/") || trimmed.includes("\\") || path.isAbsolute(trimmed)) {
    return {
      valid: false,
      message: "Nom de projet invalide. Indiquez uniquement un nom de dossier (sans chemin).",
    };
  }

  if (trimmed.length > 214) {
    return { valid: false, message: "Le nom du projet est trop long (max 214 caractères)." };
  }

  if (!PROJECT_NAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      message:
        "Nom de projet invalide. Utilisez des lettres minuscules, chiffres, tirets, points ou underscores (ex: mon-projet).",
    };
  }

  return { valid: true, name: trimmed, packageName: trimmed };
}

export function validateTargetDir(targetDir) {
  if (!fs.existsSync(targetDir)) {
    return { valid: true };
  }

  const stat = fs.statSync(targetDir);
  if (!stat.isDirectory()) {
    return { valid: false, message: `Le chemin "${targetDir}" existe déjà et n'est pas un dossier.` };
  }

  const entries = fs.readdirSync(targetDir);
  if (entries.length > 0) {
    return {
      valid: false,
      message: `Le dossier "${targetDir}" existe déjà et n'est pas vide. Choisissez un autre nom ou un dossier vide.`,
    };
  }

  return { valid: true };
}
