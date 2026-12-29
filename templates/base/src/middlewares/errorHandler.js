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
  const isProduction = process.env.NODE_ENV === "production";

  console.error(
    `[error] ${req.method} ${req.originalUrl} -> ${statusCode} : ${err.message}`,
    err.stack || ""
  );

  const message =
    statusCode === 400
      ? "Requête invalide."
      : statusCode === 404
        ? "Ressource introuvable."
        : "Une erreur interne est survenue.";

  if (isApiRoute) {
    return res.status(statusCode).json({
      success: false,
      message,
      status: statusCode,
      ...(isProduction ? {} : { error: err.message }),
    });
  }

  return res.status(statusCode).render("error", {
    title: statusCode === 404 ? "Page introuvable" : statusCode >= 500 ? "Erreur serveur" : "Requête invalide",
    appName: process.env.APP_NAME || "My Express Application",
    path: req.originalUrl,
    code: statusCode,
    message,
    detail: isProduction ? null : err.message,
  });
}
