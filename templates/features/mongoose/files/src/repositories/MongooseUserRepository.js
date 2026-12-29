import { User } from "../models/User.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toUser(document) {
  if (!document) {
    return null;
  }
  return {
    id: document._id,
    name: document.name,
    email: document.email,
    role: document.role,
  };
}

export class MongooseUserRepository {
  async findAll({ search = "", role } = {}) {
    const filter = {};

    if (role) {
      filter.role = role;
    }

    const term = search.trim().toLowerCase();
    if (term) {
      const pattern = new RegExp(escapeRegex(term), "i");
      filter.$or = [{ name: pattern }, { email: pattern }];
    }

    const documents = await User.find(filter).sort({ createdAt: 1, _id: 1 }).lean();
    return documents.map(toUser);
  }

  async findById(id) {
    const document = await User.findById(id).lean();
    return toUser(document);
  }

  async findByEmail(email) {
    const document = await User.findOne({ email: email.trim().toLowerCase() }).lean();
    return toUser(document);
  }

  async create({ name, email, role }) {
    const document = await User.create({ name, email, role });
    return toUser(document);
  }

  async update(id, { name, email, role }) {
    const document = await User.findByIdAndUpdate(
      id,
      { name, email, role },
      { returnDocument: "after", runValidators: true }
    ).lean();
    return toUser(document);
  }

  async delete(id) {
    const result = await User.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  async clear() {
    await User.deleteMany({});
  }
}
