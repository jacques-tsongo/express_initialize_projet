export default {
  id: "mysql",
  label: "MySQL",
  group: "database",
  dependencies: {
    mysql2: "^3.27.0",
  },
  scripts: {
    "db:migrate": "node src/db/migrate.js",
    "db:seed": "node src/db/seed.js",
  },
  env: {
    DB_HOST: "localhost",
    DB_PORT: "3306",
    DB_USER: "app",
    DB_PASSWORD: "app",
    DB_NAME: "express_app",
  },
  inject: {
    "user-repository-imports": 'import { SqlUserRepository } from "./SqlUserRepository.js";',
    "user-repository-implementation": "UserRepositoryImplementation = SqlUserRepository;",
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
  conflicts: ["postgres", "mongoose", "sequelize"],
};
