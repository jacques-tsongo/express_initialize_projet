import "dotenv/config";
import pg from "pg";
import { logger } from "./logger.js";

const { Pool } = pg;

const DEFAULT_DB_CONFIG = Object.freeze({
  host: "localhost",
  port: 5432,
  user: "app",
  password: "app",
  database: "express_app",
});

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
  const host = readValue(source, "DB_HOST", DEFAULT_DB_CONFIG.host);
  const user = readValue(source, "DB_USER", DEFAULT_DB_CONFIG.user);
  const password = readValue(source, "DB_PASSWORD", DEFAULT_DB_CONFIG.password);
  const database = readValue(source, "DB_NAME", DEFAULT_DB_CONFIG.database);
  const rawPort = readValue(source, "DB_PORT", String(DEFAULT_DB_CONFIG.port));
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push(`DB_PORT doit être un entier entre 1 et 65535 (reçu : "${rawPort}").`);
  }

  if (errors.length > 0) {
    throw new Error(
      `Configuration de la base de données invalide :\n${errors
        .map((error) => `- ${error}`)
        .join("\n")}`
    );
  }

  return { host, port, user, password, database };
}

export const dbConfig = Object.freeze(loadDatabaseConfig());

export const pool = new Pool({
  ...dbConfig,
  max: 10,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

pool.on("error", (error) => {
  logger.error({ err: error }, "Erreur inattendue du pool PostgreSQL");
});

export async function connectDatabase() {
  try {
    await pool.query("SELECT 1");
  } catch (error) {
    throw new Error(
      `Connexion à PostgreSQL impossible (${dbConfig.host}:${dbConfig.port}/${dbConfig.database}) : ${error.message}. Vérifiez que la base est démarrée (docker compose up -d) et les variables DB_* du fichier .env.`,
      { cause: error }
    );
  }
}

export async function closeDatabase() {
  await pool.end();
}

export async function query(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}
