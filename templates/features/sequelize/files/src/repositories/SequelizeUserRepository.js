import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "../models/User.js";

const USER_ATTRIBUTES = ["id", "name", "email", "role"];

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function toUser(user) {
  if (!user) {
    return null;
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export class SequelizeUserRepository {
  async findAll({ search = "", role } = {}) {
    const where = {};

    if (role) {
      where.role = role;
    }

    const term = search.trim().toLowerCase();
    if (term) {
      const pattern = `%${escapeLikePattern(term)}%`;
      where[Op.or] = [
        sequelize.where(sequelize.fn("LOWER", sequelize.col("name")), { [Op.like]: pattern }),
        sequelize.where(sequelize.fn("LOWER", sequelize.col("email")), { [Op.like]: pattern }),
      ];
    }

    const users = await User.findAll({
      where,
      attributes: USER_ATTRIBUTES,
      order: [
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
    });
    return users.map(toUser);
  }

  async findById(id) {
    const user = await User.findByPk(id, { attributes: USER_ATTRIBUTES });
    return toUser(user);
  }

  async findByEmail(email) {
    const user = await User.findOne({
      where: { email: email.trim().toLowerCase() },
      attributes: USER_ATTRIBUTES,
    });
    return toUser(user);
  }

  async create({ name, email, role }) {
    const user = await User.create({ name, email, role });
    return toUser(user);
  }

  async update(id, { name, email, role }) {
    const user = await User.findByPk(id);
    if (!user) {
      return null;
    }
    await user.update({ name, email, role });
    return toUser(user);
  }

  async delete(id) {
    const deleted = await User.destroy({ where: { id } });
    return deleted > 0;
  }

  async clear() {
    await User.destroy({ where: {} });
  }
}
