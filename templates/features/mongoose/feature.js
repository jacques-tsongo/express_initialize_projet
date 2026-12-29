export default {
  id: "mongoose",
  label: "MongoDB (Mongoose)",
  group: "database",
  dependencies: {
    mongoose: "^9.13.7",
  },
  scripts: {
    "db:seed": "node src/db/seed.js",
  },
  env: {
    MONGODB_URI: "mongodb://app:app@localhost:27017/express_app?authSource=admin",
  },
  inject: {
    "user-repository-imports": 'import { MongooseUserRepository } from "./MongooseUserRepository.js";',
    "user-repository-implementation": "UserRepositoryImplementation = MongooseUserRepository;",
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
  conflicts: ["postgres", "mysql", "sequelize"],
};
