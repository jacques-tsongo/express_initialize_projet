<<<<<<< HEAD:templates/base/src/middlewares/notFound.js
import { env } from "../config/env.js";

export function notFoundHandler(req, res, _next) {
  const isApiRoute = req.originalUrl.startsWith("/api") || !req.app.get("view engine");
=======
export function notFoundHandler(req, res) {
  const isApiRoute = req.originalUrl.startsWith("/api");
>>>>>>> origin/main:templates/default/src/middlewares/notFound.js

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
<<<<<<< HEAD:templates/base/src/middlewares/notFound.js
    appName: env.appName,
=======
    appName: process.env.APP_NAME || "Mon application Express",
>>>>>>> origin/main:templates/default/src/middlewares/notFound.js
    path: req.originalUrl,
  });
}
