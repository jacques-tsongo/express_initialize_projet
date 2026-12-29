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

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info(`Signal ${signal} reçu, arrêt du serveur en cours...`);

  const forceExitTimer = setTimeout(() => {
    logger.error("Arrêt forcé : le serveur ne s'est pas arrêté dans les délais.");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close((error) => {
    clearTimeout(forceExitTimer);
    if (error) {
      logger.error({ err: error }, "Erreur lors de l'arrêt du serveur");
      process.exit(1);
    }
    logger.info("Serveur arrêté proprement.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Promesse rejetée non gérée");
  server.close(() => process.exit(1));
});

process.on("uncaughtException", (error) => {
  logger.error({ err: error }, "Exception non capturée");
  process.exit(1);
});

// @inject:shutdown
