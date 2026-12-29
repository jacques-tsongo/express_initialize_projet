import { env } from "../config/env.js";

export function notFoundHandler(req, res, _next) {
  const isApiRoute = req.originalUrl.startsWith("/api") || !req.app.get("view engine");

  if (isApiRoute) {
    return res.status(404).json({
      success: false,
      message: "Route API introuvable.",
      status: 404,
      path: req.originalUrl,
    });
  }

  return res.status(404).render("404", {
    title: "Page introuvable",
    appName: env.appName,
    path: req.originalUrl,
  });
}
