import { env } from "../config/env.js";

export class HomeController {
  static welcome(req, res) {
    res.status(200).render("welcome", {
      title: "Node.js & Express.js",
<<<<<<< HEAD:templates/base/src/controllers/HomeController.js
      appName: env.appName,
=======
      appName: process.env.APP_NAME || "Mon application Express",
>>>>>>> origin/main:templates/default/src/controllers/HomeController.js
    });
  }

  static home(req, res) {
    res.status(200).render("home", {
      title: "Accueil",
<<<<<<< HEAD:templates/base/src/controllers/HomeController.js
      appName: env.appName,
=======
      appName: process.env.APP_NAME || "Mon application Express",
>>>>>>> origin/main:templates/default/src/controllers/HomeController.js
    });
  }
}
