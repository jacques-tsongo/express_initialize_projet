const CREATE_USERS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY users_email_unique (email),
  CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

let database;

try {
  database = await import("../config/database.js");
  await database.connectDatabase();
  await database.pool.query(CREATE_USERS_TABLE_SQL);
  await database.closeDatabase();
  console.log("Migration terminée : la table users est prête.");
} catch (error) {
  console.error(`❌ Migration impossible : ${error.message}`);
  if (database) {
    await database.closeDatabase().catch(() => {});
  }
  process.exit(1);
}
