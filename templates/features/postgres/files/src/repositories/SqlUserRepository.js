import { randomUUID } from "node:crypto";
import { query } from "../config/database.js";

const USER_COLUMNS = "id, name, email, role";

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

export class SqlUserRepository {
  async findAll({ search = "", role } = {}) {
    const conditions = [];
    const params = [];

    if (role) {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    const term = search.trim().toLowerCase();
    if (term) {
      params.push(`%${escapeLikePattern(term)}%`);
      conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")}` : "";
    const sql = `SELECT ${USER_COLUMNS} FROM users${whereClause} ORDER BY created_at ASC, id ASC`;
    return query(sql, params);
  }

  async findById(id) {
    const rows = await query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
    return rows[0] ?? null;
  }

  async findByEmail(email) {
    const rows = await query(`SELECT ${USER_COLUMNS} FROM users WHERE email = $1`, [
      email.trim().toLowerCase(),
    ]);
    return rows[0] ?? null;
  }

  async create({ name, email, role }) {
    const id = randomUUID();
    const rows = await query(
      `INSERT INTO users (id, name, email, role) VALUES ($1, $2, $3, $4) RETURNING ${USER_COLUMNS}`,
      [id, name, email, role]
    );
    return rows[0];
  }

  async update(id, { name, email, role }) {
    const rows = await query(
      `UPDATE users SET name = $2, email = $3, role = $4, updated_at = NOW() WHERE id = $1 RETURNING ${USER_COLUMNS}`,
      [id, name, email, role]
    );
    return rows[0] ?? null;
  }

  async delete(id) {
    const rows = await query("DELETE FROM users WHERE id = $1 RETURNING id", [id]);
    return rows.length > 0;
  }

  async clear() {
    await query("DELETE FROM users", []);
  }
}
