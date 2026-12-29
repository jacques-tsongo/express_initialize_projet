import "dotenv/config";

const DEFAULT_APP_NAME = "My Express Application";
const DEFAULT_NODE_ENV = "development";
const DEFAULT_PORT = 3000;
const DEFAULT_CORS_ORIGINS = ["http://localhost:3000"];
const VALID_NODE_ENVS = new Set(["development", "test", "production"]);

function readString(source, key) {
  const value = source[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  return String(value).trim();
}

function parseAppName(rawValue) {
  return rawValue ? rawValue : DEFAULT_APP_NAME;
}

function parseNodeEnv(rawValue, errors) {
  if (!rawValue) {
    return DEFAULT_NODE_ENV;
  }
  if (!VALID_NODE_ENVS.has(rawValue)) {
    errors.push(
      `NODE_ENV doit valoir development, test ou production (reçu : "${rawValue}").`
    );
    return DEFAULT_NODE_ENV;
  }
  return rawValue;
}

function parsePort(rawValue, errors) {
  if (!rawValue) {
    return DEFAULT_PORT;
  }
  const port = Number(rawValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push(`PORT doit être un entier entre 1 et 65535 (reçu : "${rawValue}").`);
    return DEFAULT_PORT;
  }
  return port;
}

function parseCorsOrigins(rawValue, errors) {
  if (!rawValue) {
    return [...DEFAULT_CORS_ORIGINS];
  }

  const origins = [];
  for (const rawOrigin of rawValue.split(",")) {
    const origin = rawOrigin.trim();
    if (!origin) {
      continue;
    }

    let url;
    try {
      url = new URL(origin);
    } catch {
      errors.push(
        `L'origine "${origin}" de CORS_ORIGINS est invalide (ex. http://localhost:3000).`
      );
      continue;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      errors.push(
        `L'origine "${origin}" de CORS_ORIGINS doit commencer par http:// ou https://.`
      );
      continue;
    }

    if (url.origin !== origin) {
      errors.push(
        `L'origine "${origin}" de CORS_ORIGINS doit être une origine complète sans chemin ni slash final (ex. http://localhost:3000).`
      );
      continue;
    }

    if (!origins.includes(origin)) {
      origins.push(origin);
    }
  }

  if (origins.length === 0) {
    errors.push(
      "CORS_ORIGINS doit contenir au moins une origine valide (ex. http://localhost:3000)."
    );
  }

  return origins;
}

export function loadEnv(source = process.env) {
  const errors = [];
  const appName = parseAppName(readString(source, "APP_NAME"));
  const nodeEnv = parseNodeEnv(readString(source, "NODE_ENV"), errors);
  const port = parsePort(readString(source, "PORT"), errors);
  const corsOrigins = parseCorsOrigins(readString(source, "CORS_ORIGINS"), errors);

  if (errors.length > 0) {
    throw new Error(
      `Configuration invalide :\n${errors.map((error) => `- ${error}`).join("\n")}`
    );
  }

  const isProduction = nodeEnv === "production";
  const isTest = nodeEnv === "test";

  return Object.freeze({
    appName,
    nodeEnv,
    isProduction,
    isTest,
    port,
    corsOrigins: Object.freeze(corsOrigins),
    logLevel: isProduction ? "info" : isTest ? "silent" : "debug",
  });
}

export const env = loadEnv();
