const SEED_USERS = Object.freeze([
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Alice Martin",
    email: "alice@example.com",
    role: "admin",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Bruno Dupont",
    email: "bruno@example.com",
    role: "user",
  },
]);

const INSERT_USER_SQL = `
INSERT INTO users (id, name, email, role)
VALUES (?, ?, ?, ?)
ON DUPLICATE KEY UPDATE id = id
`;

function migrationHint(error) {
  return error?.code === "ER_NO_SUCH_TABLE" ? " Lancez d'abord npm run db:migrate." : "";
}

let database;

try {
  database = await import("../config/database.js");
  await database.connectDatabase();

  for (const user of SEED_USERS) {
    await database.pool.execute(INSERT_USER_SQL, [
      user.id,
      user.name,
      user.email,
      user.role,
    ]);
  }

  await database.closeDatabase();
  console.log("Seed terminé : les utilisateurs de démonstration sont présents sans doublon.");
} catch (error) {
  console.error(`❌ Seed impossible : ${error.message}${migrationHint(error)}`);
  if (database) {
    await database.closeDatabase().catch(() => {});
  }
  process.exit(1);
}
