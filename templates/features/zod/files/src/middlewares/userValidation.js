import { z } from "zod";

const INVALID_BODY_MESSAGE = "Données utilisateur invalides.";
const INVALID_QUERY_MESSAGE = "Paramètres de requête invalides.";

const userBodySchema = z.object({
  name: z
    .string({ error: "Le nom doit contenir entre 2 et 100 caractères." })
    .trim()
    .min(2, "Le nom doit contenir entre 2 et 100 caractères.")
    .max(100, "Le nom doit contenir entre 2 et 100 caractères."),
  email: z
    .string({ error: "L'adresse e-mail est invalide." })
    .trim()
    .toLowerCase()
    .pipe(z.email("L'adresse e-mail est invalide.")),
  role: z
    .enum(["user", "admin"], { error: "Le rôle doit être user ou admin." })
    .optional()
    .default("user"),
});

const listQuerySchema = z.object({
  search: z
    .string({ error: "La recherche doit être une chaîne de caractères." })
    .trim()
    .max(100, "La recherche ne doit pas dépasser 100 caractères.")
    .optional()
    .default(""),
  role: z.enum(["user", "admin"], { error: "Le rôle doit être user ou admin." }).optional(),
});

function formatIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "body",
    message: issue.message,
  }));
}

function sendValidationError(res, message, error) {
  return res.status(400).json({
    success: false,
    message,
    status: 400,
    errors: formatIssues(error),
  });
}

function getValidated(req) {
  return req.validated ?? {};
}

export function validateCreateUser(req, res, next) {
  const result = userBodySchema.safeParse(req.body ?? {});
  if (!result.success) {
    return sendValidationError(res, INVALID_BODY_MESSAGE, result.error);
  }
  req.validated = { ...getValidated(req), body: result.data };
  return next();
}

export function validateUpdateUser(req, res, next) {
  const result = userBodySchema.safeParse(req.body ?? {});
  if (!result.success) {
    return sendValidationError(res, INVALID_BODY_MESSAGE, result.error);
  }
  req.validated = { ...getValidated(req), body: result.data };
  return next();
}

export function validateListUsers(req, res, next) {
  const result = listQuerySchema.safeParse(req.query ?? {});
  if (!result.success) {
    return sendValidationError(res, INVALID_QUERY_MESSAGE, result.error);
  }
  req.validated = { ...getValidated(req), query: result.data };
  return next();
}
