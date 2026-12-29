import { UserService } from "../services/UserService.js";

export class UserController {
  static index(req, res) {
    const query = req.validated?.query ?? req.query;
    const search = typeof query.search === "string" ? query.search.trim() : "";
    const role = typeof query.role === "string" && query.role !== "" ? query.role : undefined;
    const users = UserService.list({ search, role });

    res.status(200).json({ success: true, count: users.length, data: users });
  }

  static show(req, res) {
    const user = UserService.getById(req.params.id);
    res.status(200).json({ success: true, data: user });
  }

  static create(req, res) {
    const body = req.validated?.body ?? req.body;
    const user = UserService.create(body);
    res.status(201).json({ success: true, data: user });
  }

  static update(req, res) {
    const body = req.validated?.body ?? req.body;
    const user = UserService.update(req.params.id, body);
    res.status(200).json({ success: true, data: user });
  }

  static destroy(req, res) {
    UserService.remove(req.params.id);
    res.status(204).end();
  }
}
