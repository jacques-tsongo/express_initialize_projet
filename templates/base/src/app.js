import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
// @inject:imports
import webRoutes from "./routes/web.js";
import apiRoutes from "./routes/api.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "..", "public")));
// @inject:middlewares

app.use("/", webRoutes);
app.use("/api", apiRoutes);
// @inject:routes

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
