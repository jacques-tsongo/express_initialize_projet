import { randomUUID } from "node:crypto";
import { pool } from "../config/database.js";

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
      conditions.push("role = ?");
    }

    const term = search.trim().toLowerCase();
    if (term) {
      const pattern = `%${escapeLikePattern(term)}%`;
      conditions.push("(LOWER(name) LIKE ? OR LOWER(email) LIKE ?)");
      params.push(pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")}` : "";
    const sql = `SELECT ${USER_COLUMNS} FROM users${whereClause} ORDER BY created_at ASC, id ASC`;
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async findById(id) {
    const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
    return rows[0] ?? null;
  }

  async findByEmail(email) {
    const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} FROM users WHERE email = ?`, [
      email.trim().toLowerCase(),
    ]);
    return rows[0] ?? null;
  }

  async create({ name, email, role }) {
    const id = randomUUID();
    await pool.execute("INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)", [
      id,
      name,
      email,
      role,
    ]);
    return { id, name, email, role };
  }

  async update(id, { name, email, role }) {
    await pool.execute(
      "UPDATE users SET name = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [name, email, role, id]
    );
    const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
    return rows[0] ?? null;
  }

  async delete(id) {
    const [result] = await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }

  async clear() {
    await pool.execute("DELETE FROM users");
  }
}
