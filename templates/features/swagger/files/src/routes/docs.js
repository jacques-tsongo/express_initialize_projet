import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { buildSwaggerDocument } from "../docs/swagger.js";

const router = Router();

export function openApiDocumentHandler(req, res) {
  res.json(buildSwaggerDocument(req.app));
}

router.get("/json", openApiDocumentHandler);
router.get("/swagger.json", openApiDocumentHandler);
router.get("/", (req, res) => {
  const document = buildSwaggerDocument(req.app);
  res.type("html").send(swaggerUi.generateHTML(document, { customSiteTitle: "Documentation API" }));
});
router.use("/", swaggerUi.serve);

export default router;
