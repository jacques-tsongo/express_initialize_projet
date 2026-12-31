import "dotenv/config";
import { Sequelize } from "sequelize";
import { dialect } from "./dialect.js";

const DIALECT_LABELS = Object.freeze({
  postgres: "PostgreSQL",
  mysql: "MySQL",
});

const DEFAULT_PORTS = Object.freeze({
  postgres: 5432,
  mysql: 3306,
});

const DEFAULT_DB_CONFIG = Object.freeze({
  host: "localhost",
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
  const rawPort = readValue(source, "DB_PORT", String(DEFAULT_PORTS[dialect]));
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

export const sequelize = new Sequelize({
  dialect,
  host: dbConfig.host,
  port: dbConfig.port,
  username: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.database,
  logging: false,
  define: {
    underscored: true,
  },
});

export async function connectDatabase() {
  try {
    await sequelize.authenticate();
  } catch (error) {
    throw new Error(
      `Connexion à ${DIALECT_LABELS[dialect]} impossible (${dbConfig.host}:${dbConfig.port}/${dbConfig.database}) : ${error.message}. Vérifiez que la base est démarrée (docker compose up -d) et les variables DB_* du fichier .env.`,
      { cause: error }
    );
  }
}

export async function closeDatabase() {
  await sequelize.close();
}
