let env;
let logger;
let app;

try {
  ({ env } = await import("./config/env.js"));
  ({ logger } = await import("./config/logger.js"));
  ({ default: app } = await import("./app.js"));
} catch (error) {
  console.error(`❌ ${error.message}`);
  process.exit(1);
}

const PORT = env.port;

// @inject:startup

const server = app.listen(PORT, () => {
  logger.info(`${env.appName} est démarré.`);
  logger.info(`Serveur en cours d'exécution sur http://localhost:${PORT}`);
  logger.info(`Environnement : ${env.nodeEnv}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    logger.error(`Le port ${PORT} est déjà utilisé. Modifiez PORT dans le fichier .env.`);
  } else {
    logger.error(`Erreur lors du démarrage du serveur : ${error.message}`);
  }
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Promesse rejetée non gérée");
  server.close(() => process.exit(1));
});

process.on("uncaughtException", (error) => {
  logger.error({ err: error }, "Exception non capturée");
  process.exit(1);
});

// @inject:shutdown
