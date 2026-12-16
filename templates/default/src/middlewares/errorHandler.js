export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  const isApiRoute = req.originalUrl.startsWith("/api");
  const isProduction = process.env.NODE_ENV === "production";

  const message = statusCode === 404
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

  return res.status(statusCode).render("404", {
    title: statusCode === 404 ? "Page introuvable" : "Erreur serveur",
    appName: process.env.APP_NAME || "My Express Application",
    path: req.originalUrl,
    message: isProduction ? message : err.message,
  });
}
