let env;
let app;

try {
  ({ env } = await import("./config/env.js"));
  ({ default: app } = await import("./app.js"));
} catch (error) {
  console.error(`❌ ${error.message}`);
  process.exit(1);
}

const PORT = env.port;

// @inject:startup

const server = app.listen(PORT, () => {
  console.log(`✅ ${env.appName} est démarré.`);
  console.log(`➡️  Serveur en cours d'exécution sur http://localhost:${PORT}`);
  console.log(`➡️  Environnement : ${env.nodeEnv}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`❌ Le port ${PORT} est déjà utilisé. Modifiez PORT dans le fichier .env.`);
  } else {
    console.error("❌ Erreur lors du démarrage du serveur :", error.message);
  }
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("❌ Promesse rejetée non gérée :", reason);
  server.close(() => process.exit(1));
});

process.on("uncaughtException", (error) => {
  console.error("❌ Exception non capturée :", error.message);
  process.exit(1);
});

// @inject:shutdown
