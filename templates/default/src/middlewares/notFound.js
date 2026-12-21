export function notFoundHandler(req, res) {
  const isApiRoute = req.originalUrl.startsWith("/api");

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
    appName: process.env.APP_NAME || "Mon application Express",
    path: req.originalUrl,
  });
}
