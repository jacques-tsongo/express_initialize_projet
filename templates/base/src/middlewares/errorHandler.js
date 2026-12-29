import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode <= 599
      ? err.statusCode
      : Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
        ? err.status
        : 500;

  const isApiRoute = req.originalUrl.startsWith("/api") || !req.app.get("view engine");
  const isProduction = env.isProduction;
  const isHttpError = err.name === "HttpError";

  logger.error(
    { err, statusCode, method: req.method, url: req.originalUrl },
    `${req.method} ${req.originalUrl} -> ${statusCode} : ${err.message}`
  );

  const defaultMessage =
    statusCode === 400
      ? "Requête invalide."
      : statusCode === 404
        ? "Ressource introuvable."
        : statusCode === 409
          ? "Conflit : la ressource existe déjà."
          : "Une erreur interne est survenue.";

  const message = isHttpError && err.message ? err.message : defaultMessage;
  const details = isHttpError && Array.isArray(err.details) ? err.details : undefined;

  if (isApiRoute) {
    return res.status(statusCode).json({
      success: false,
      message,
      status: statusCode,
      ...(details ? { errors: details } : {}),
      ...(isProduction ? {} : { error: err.message }),
    });
  }

  return res.status(statusCode).render("error", {
    title:
      statusCode === 404
        ? "Page introuvable"
        : statusCode >= 500
          ? "Erreur serveur"
          : statusCode === 409
            ? "Conflit"
            : "Requête invalide",
    appName: env.appName,
    path: req.originalUrl,
    code: statusCode,
    message,
    detail: isProduction ? null : err.message,
  });
}
