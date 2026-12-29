import path from "node:path";
import { SequelizeStorage, Umzug } from "umzug";
import { sequelize } from "../config/database.js";

const migrationsDir = path.join(import.meta.dirname, "migrations");

export const migrator = new Umzug({
  migrations: {
    glob: ["*.js", { cwd: migrationsDir }],
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: undefined,
});
