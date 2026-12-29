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
VALUES ($1, $2, $3, $4)
ON CONFLICT DO NOTHING
RETURNING id
`;

function migrationHint(error) {
  return error?.code === "42P01" ? " Lancez d'abord npm run db:migrate." : "";
}

let database;

try {
  database = await import("../config/database.js");
  await database.connectDatabase();
  let inserted = 0;

  for (const user of SEED_USERS) {
    const rows = await database.query(INSERT_USER_SQL, [
      user.id,
      user.name,
      user.email,
      user.role,
    ]);
    inserted += rows.length;
  }

  await database.closeDatabase();
  console.log(
    `Seed terminé : ${inserted} utilisateur(s) ajouté(s), ${SEED_USERS.length - inserted} déjà présent(s).`
  );
} catch (error) {
  console.error(`❌ Seed impossible : ${error.message}${migrationHint(error)}`);
  if (database) {
    await database.closeDatabase().catch(() => {});
  }
  process.exit(1);
}
