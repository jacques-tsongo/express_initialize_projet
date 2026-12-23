export class HomeController {
  static welcome(req, res) {
    res.status(200).render("welcome", {
      title: "Node.js & Express.js",
      appName: process.env.APP_NAME || "Mon application Express",
    });
  }

  static home(req, res) {
    res.status(200).render("home", {
      title: "Accueil",
      appName: process.env.APP_NAME || "Mon application Express",
    });
  }
}
