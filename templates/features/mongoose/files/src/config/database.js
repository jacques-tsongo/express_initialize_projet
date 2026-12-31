import "dotenv/config";
import mongoose from "mongoose";
import { logger } from "./logger.js";

const DEFAULT_MONGODB_URI = "mongodb://app:app@localhost:27017/express_app?authSource=admin";
const MONGODB_URI_PATTERN = /^mongodb(\+srv)?:\/\/[^\s]+$/;

function readValue(source, key, fallback) {
  const raw = source[key];
  if (raw === undefined || raw === null) {
    return fallback;
  }
  const value = String(raw).trim();
  return value === "" ? fallback : value;
}

export function loadDatabaseConfig(source = process.env) {
  const errors = [];
  const uri = readValue(source, "MONGODB_URI", DEFAULT_MONGODB_URI);

  if (!MONGODB_URI_PATTERN.test(uri)) {
    errors.push(
      'MONGODB_URI doit être une URI valide commençant par "mongodb://" ou "mongodb+srv://".'
    );
  }

  if (errors.length > 0) {
    throw new Error(
      `Configuration de la base de données invalide :\n${errors
        .map((error) => `- ${error}`)
        .join("\n")}`
    );
  }

  return { uri };
}

function redactMongoUri(uri) {
  return uri.replace(/\/\/[^/@]+@/, "//***@");
}

export const dbConfig = Object.freeze(loadDatabaseConfig());

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) {
    return;
  }
  listenersAttached = true;
  mongoose.connection.on("error", (error) => {
    logger.error({ err: error }, "Erreur inattendue de la connexion MongoDB");
  });
}

export async function connectDatabase() {
  try {
    await mongoose.connect(dbConfig.uri, { serverSelectionTimeoutMS: 5000 });
    attachConnectionListeners();
  } catch (error) {
    await mongoose.disconnect().catch(() => {});
    throw new Error(
      `Connexion à MongoDB impossible (${redactMongoUri(dbConfig.uri)}) : ${error.message}. Vérifiez que la base est démarrée (docker compose up -d) et la variable MONGODB_URI du fichier .env.`,
      { cause: error }
    );
  }
}

export async function closeDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
