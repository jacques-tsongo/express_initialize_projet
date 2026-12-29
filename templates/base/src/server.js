import "dotenv/config";
import app from "./app.js";
import { appConfig } from "./config/app.config.js";

const PORT = appConfig.port;

// @inject:startup

const server = app.listen(PORT, () => {
  console.log(`✅ ${appConfig.name} est démarré.`);
  console.log(`➡️  Serveur en cours d'exécution sur http://localhost:${PORT}`);
  console.log(`➡️  Environnement : ${appConfig.env}`);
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
