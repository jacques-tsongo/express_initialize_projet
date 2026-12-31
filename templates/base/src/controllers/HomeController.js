import { env } from "../config/env.js";

export class HomeController {
  static welcome(req, res) {
    res.status(200).render("welcome", {
      title: "Node.js & Express.js",
      appName: env.appName,
    });
  }

  static home(req, res) {
    res.status(200).render("home", {
      title: "Accueil",
      appName: env.appName,
    });
  }
}
