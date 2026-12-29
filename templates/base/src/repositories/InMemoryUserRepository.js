import { randomUUID } from "node:crypto";

export class InMemoryUserRepository {
  #users = new Map();

  constructor(initialUsers = []) {
    for (const user of initialUsers) {
      this.#users.set(user.id, { ...user });
    }
  }

  async findAll({ search = "", role } = {}) {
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

  async findById(id) {
    const user = this.#users.get(id);
    return user ? { ...user } : null;
  }

  async findByEmail(email) {
    const normalized = email.trim().toLowerCase();
    for (const user of this.#users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return { ...user };
      }
    }
    return null;
  }

  async create({ name, email, role }) {
    const user = { id: randomUUID(), name, email, role };
    this.#users.set(user.id, user);
    return { ...user };
  }

  async update(id, { name, email, role }) {
    const existing = this.#users.get(id);
    if (!existing) {
      return null;
    }
    const updated = { ...existing, name, email, role };
    this.#users.set(id, updated);
    return { ...updated };
  }

  async delete(id) {
    return this.#users.delete(id);
  }

  async clear() {
    this.#users.clear();
  }
}
