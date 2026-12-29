export default {
  id: "sequelize",
  label: "Sequelize",
  group: "database",
  dependencies: {
    sequelize: "^6.37.8",
    umzug: "^3.8.3",
  },
  scripts: {
    "db:migrate": "node src/db/migrate.js",
    "db:seed": "node src/db/seed.js",
  },
  env: {
    DB_HOST: "localhost",
    DB_USER: "app",
    DB_PASSWORD: "app",
    DB_NAME: "express_app",
  },
  inject: {
    "user-repository-imports":
      'import { SequelizeUserRepository } from "./SequelizeUserRepository.js";',
    "user-repository-implementation": "UserRepositoryImplementation = SequelizeUserRepository;",
    "user-test-cleanup": [
      'import { after } from "node:test";',
      'import { closeDatabase } from "../src/config/database.js";',
      "",
      "after(async () => {",
      "  await closeDatabase();",
      "});",
    ],
    startup: [
      "try {",
      '  const { connectDatabase } = await import("./config/database.js");',
      "  await connectDatabase();",
      "} catch (error) {",
      "  logger.error(`❌ ${error.message}`);",
      "  process.exit(1);",
      "}",
    ],
  },
  conflicts: ["postgres", "mysql", "mongoose"],
  option: {
    key: "dialect",
    question: "Dialecte SQL pour Sequelize :",
    defaultValue: "postgres",
    choices: [
      { value: "postgres", label: "PostgreSQL" },
      { value: "mysql", label: "MySQL" },
    ],
  },
  variants: {
    postgres: {
      dependencies: {
        pg: "^8.23.1",
      },
      env: {
        DB_PORT: "5432",
      },
    },
    mysql: {
      dependencies: {
        mysql2: "^3.27.0",
      },
      env: {
        DB_PORT: "3306",
      },
    },
  },
};
