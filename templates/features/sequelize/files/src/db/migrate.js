let database;

try {
  database = await import("../config/database.js");
  await database.connectDatabase();
  const { migrator } = await import("./migrator.js");
  const executed = await migrator.up();
  await database.closeDatabase();
  console.log(
    `Migration terminée : ${executed.length} migration(s) appliquée(s), la table users est prête.`
  );
} catch (error) {
  console.error(`❌ Migration impossible : ${error.message}`);
  if (database) {
    await database.closeDatabase().catch(() => {});
  }
  process.exit(1);
}
