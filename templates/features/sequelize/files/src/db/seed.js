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

function migrationHint(error) {
  const code = error?.original?.code ?? error?.code;
  return code === "42P01" || code === "ER_NO_SUCH_TABLE"
    ? " Lancez d'abord npm run db:migrate."
    : "";
}

let database;
let User;

try {
  database = await import("../config/database.js");
  await database.connectDatabase();
  ({ User } = await import("../models/User.js"));

  let inserted = 0;

  for (const user of SEED_USERS) {
    const [, created] = await User.findOrCreate({
      where: { id: user.id },
      defaults: { name: user.name, email: user.email, role: user.role },
    });
    if (created) {
      inserted += 1;
    }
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
