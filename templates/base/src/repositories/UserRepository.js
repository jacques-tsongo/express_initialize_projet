import { randomUUID } from "node:crypto";

export class InMemoryUserRepository {
  #users = new Map();

  constructor(initialUsers = []) {
    for (const user of initialUsers) {
      this.#users.set(user.id, { ...user });
    }
  }

  findAll({ search = "", role } = {}) {
    const term = search.trim().toLowerCase();
    const users = [];

    for (const user of this.#users.values()) {
      if (role && user.role !== role) {
        continue;
      }
      if (
        term &&
        !user.name.toLowerCase().includes(term) &&
        !user.email.toLowerCase().includes(term)
      ) {
        continue;
      }
      users.push({ ...user });
    }

    return users;
  }

  findById(id) {
    const user = this.#users.get(id);
    return user ? { ...user } : null;
  }

  findByEmail(email) {
    const normalized = email.trim().toLowerCase();
    for (const user of this.#users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return { ...user };
      }
    }
    return null;
  }

  create({ name, email, role }) {
    const user = { id: randomUUID(), name, email, role };
    this.#users.set(user.id, user);
    return { ...user };
  }

  update(id, { name, email, role }) {
    const existing = this.#users.get(id);
    if (!existing) {
      return null;
    }
    const updated = { ...existing, name, email, role };
    this.#users.set(id, updated);
    return { ...updated };
  }

  delete(id) {
    return this.#users.delete(id);
  }

  clear() {
    this.#users.clear();
  }
}

export const userRepository = new InMemoryUserRepository();
