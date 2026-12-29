import { HttpError } from "../errors/HttpError.js";
import { userRepository } from "../repositories/UserRepository.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = new Set(["user", "admin"]);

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

function assertEmailAvailable(email, ignoredId) {
  const existing = userRepository.findByEmail(email);
  if (existing && existing.id !== ignoredId) {
    throw new HttpError(409, "Un utilisateur avec cette adresse e-mail existe déjà.");
  }
}

export class UserService {
  static list({ search = "", role } = {}) {
    return userRepository.findAll({ search, role });
  }

  static getById(id) {
    const user = userRepository.findById(id);
    if (!user) {
      throw new HttpError(404, "Utilisateur introuvable.");
    }
    return user;
  }

  static create(payload) {
    const data = validateUserInput(payload);
    assertEmailAvailable(data.email);
    return userRepository.create(data);
  }

  static update(id, payload) {
    if (!userRepository.findById(id)) {
      throw new HttpError(404, "Utilisateur introuvable.");
    }
    const data = validateUserInput(payload);
    assertEmailAvailable(data.email, id);
    return userRepository.update(id, data);
  }

  static remove(id) {
    if (!userRepository.delete(id)) {
      throw new HttpError(404, "Utilisateur introuvable.");
    }
  }
}
