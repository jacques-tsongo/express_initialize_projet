import { HttpError } from "../errors/HttpError.js";
import { userRepository } from "../repositories/UserRepository.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = new Set(["user", "admin"]);
const EMAIL_CONFLICT_MESSAGE = "Un utilisateur avec cette adresse e-mail existe déjà.";
const USER_NOT_FOUND_MESSAGE = "Utilisateur introuvable.";

function normalizeRole(value) {
  if (value === undefined || value === null || value === "") {
    return "user";
  }
  return typeof value === "string" ? value.trim() : value;
}

function validateUserInput(payload) {
  const source = payload !== null && typeof payload === "object" ? payload : {};
  const name = typeof source.name === "string" ? source.name.trim() : "";
  const email = typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  const role = normalizeRole(source.role);
  const errors = [];

  if (name.length < 2 || name.length > 100) {
    errors.push({ field: "name", message: "Le nom doit contenir entre 2 et 100 caractères." });
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: "email", message: "L'adresse e-mail est invalide." });
  }
  if (typeof role !== "string" || !ROLES.has(role)) {
    errors.push({ field: "role", message: "Le rôle doit être user ou admin." });
  }

  if (errors.length > 0) {
    throw new HttpError(400, "Données utilisateur invalides.", errors);
  }

  return { name, email, role };
}

function isUniqueViolation(error) {
  const code = error?.code ?? error?.original?.code;
  return (
    code === "23505" ||
    code === "ER_DUP_ENTRY" ||
    code === 11000 ||
    error?.name === "SequelizeUniqueConstraintError"
  );
}

async function assertEmailAvailable(email, ignoredId) {
  const existing = await userRepository.findByEmail(email);
  if (existing && existing.id !== ignoredId) {
    throw new HttpError(409, EMAIL_CONFLICT_MESSAGE);
  }
}

export class UserService {
  static async list({ search = "", role } = {}) {
    return userRepository.findAll({ search, role });
  }

  static async getById(id) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new HttpError(404, USER_NOT_FOUND_MESSAGE);
    }
    return user;
  }

  static async create(payload) {
    const data = validateUserInput(payload);
    await assertEmailAvailable(data.email);
    try {
      return await userRepository.create(data);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new HttpError(409, EMAIL_CONFLICT_MESSAGE);
      }
      throw error;
    }
  }

  static async update(id, payload) {
    if (!(await userRepository.findById(id))) {
      throw new HttpError(404, USER_NOT_FOUND_MESSAGE);
    }
    const data = validateUserInput(payload);
    await assertEmailAvailable(data.email, id);
    try {
      const updated = await userRepository.update(id, data);
      if (!updated) {
        throw new HttpError(404, USER_NOT_FOUND_MESSAGE);
      }
      return updated;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new HttpError(409, EMAIL_CONFLICT_MESSAGE);
      }
      throw error;
    }
  }

  static async remove(id) {
    if (!(await userRepository.delete(id))) {
      throw new HttpError(404, USER_NOT_FOUND_MESSAGE);
    }
  }
}
