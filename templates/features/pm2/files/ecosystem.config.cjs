const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

const rootDir = __dirname;
const envPath = path.join(rootDir, ".env");
const packagePath = path.join(rootDir, "package.json");

function readEnvFile() {
  try {
    return dotenv.parse(fs.readFileSync(envPath, "utf-8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
}

function readPackageName() {
  try {
    const pkg = JSON.parse(fs.readFileSync(packagePath, "utf-8"));
    return typeof pkg.name === "string" ? pkg.name : "";
  } catch (error) {
    if (error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

function toPm2Name(value) {
  const slug = String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "express-app";
}

const fileEnv = readEnvFile();
const appName = fileEnv.APP_NAME || process.env.APP_NAME || readPackageName() || "express-app";
const nodeEnv = fileEnv.NODE_ENV || process.env.NODE_ENV || "development";
const port = String(fileEnv.PORT || process.env.PORT || "3000").trim();

module.exports = {
  apps: [
    {
      name: toPm2Name(appName),
      cwd: rootDir,
      script: "src/server.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      env: {
        ...fileEnv,
        NODE_ENV: nodeEnv,
        PORT: port,
      },
    },
  ],
};
