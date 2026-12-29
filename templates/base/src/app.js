import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
// @inject:imports
import webRoutes from "./routes/web.js";
import apiRoutes from "./routes/api.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const contentSecurityPolicyDirectives = {
  ...helmet.contentSecurityPolicy.getDefaultDirectives(),
  "style-src": ["'self'", "https://fonts.googleapis.com"],
  "font-src": ["'self'", "https://fonts.gstatic.com"],
  "script-src": ["'self'"],
  "img-src": ["'self'", "data:"],
  "connect-src": ["'self'"],
};

if (!env.isProduction) {
  contentSecurityPolicyDirectives["upgrade-insecure-requests"] = null;
}

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Trop de requêtes. Veuillez réessayer plus tard.",
    status: 429,
  },
});

app.use(helmet({ contentSecurityPolicy: { directives: contentSecurityPolicyDirectives } }));
app.use(cors({ origin: env.corsOrigins, credentials: true }));
app.use(pinoHttp({ logger }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "..", "public")));
// @inject:middlewares

app.use("/", webRoutes);
app.use("/api", apiRateLimiter);
app.use("/api", apiRoutes);
// @inject:routes

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
