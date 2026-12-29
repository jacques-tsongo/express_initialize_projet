import { body, matchedData, query, validationResult } from "express-validator";

const INVALID_BODY_MESSAGE = "Données utilisateur invalides.";
const INVALID_QUERY_MESSAGE = "Paramètres de requête invalides.";

function userBodyRules() {
  return [
    body("name")
      .isString()
      .withMessage("Le nom doit contenir entre 2 et 100 caractères.")
      .bail()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Le nom doit contenir entre 2 et 100 caractères."),
    body("email")
      .isString()
      .withMessage("L'adresse e-mail est invalide.")
      .bail()
      .trim()
      .isEmail()
      .withMessage("L'adresse e-mail est invalide.")
      .bail()
      .toLowerCase(),
    body("role")
      .optional({ values: "falsy" })
      .isString()
      .withMessage("Le rôle doit être user ou admin.")
      .bail()
      .isIn(["user", "admin"])
      .withMessage("Le rôle doit être user ou admin."),
  ];
}

function listQueryRules() {
  return [
    query("search")
      .optional({ values: "falsy" })
      .isString()
      .withMessage("La recherche doit être une chaîne de caractères.")
      .bail()
      .custom((value) => String(value).trim().length <= 100)
      .withMessage("La recherche ne doit pas dépasser 100 caractères."),
    query("role")
      .optional({ values: "falsy" })
      .isString()
      .withMessage("Le rôle doit être user ou admin.")
      .bail()
      .isIn(["user", "admin"])
      .withMessage("Le rôle doit être user ou admin."),
  ];
}

function normalizeBody(req) {
  const data = matchedData(req, { locations: ["body"] });
  return {
    body: {
      name: data.name,
      email: data.email,
      role: data.role ?? "user",
    },
  };
}

function normalizeQuery(req) {
  const data = matchedData(req, { locations: ["query"] });
  const normalized = {
    search: typeof data.search === "string" ? data.search.trim() : "",
  };
  if (typeof data.role === "string" && data.role !== "") {
    normalized.role = data.role;
  }
  return { query: normalized };
}

function createValidator(rules, normalize, errorMessage) {
  return async function validationMiddleware(req, res, next) {
    await Promise.all(rules.map((rule) => rule.run(req)));
    const result = validationResult(req);
    if (!result.isEmpty()) {
      const errors = result.array({ onlyFirstError: true }).map((error) => ({
        field: error.path ?? error.param,
        message: error.msg,
      }));
      return res.status(400).json({
        success: false,
        message: errorMessage,
        status: 400,
        errors,
      });
    }
    req.validated = { ...(req.validated ?? {}), ...normalize(req) };
    return next();
  };
}

export const validateCreateUser = createValidator(
  userBodyRules(),
  normalizeBody,
  INVALID_BODY_MESSAGE
);

export const validateUpdateUser = createValidator(
  userBodyRules(),
  normalizeBody,
  INVALID_BODY_MESSAGE
);

export const validateListUsers = createValidator(
  listQueryRules(),
  normalizeQuery,
  INVALID_QUERY_MESSAGE
);
