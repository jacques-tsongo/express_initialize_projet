import test from "node:test";
import assert from "node:assert/strict";
import {
  validateCreateUser,
  validateListUsers,
  validateUpdateUser,
} from "../src/middlewares/userValidation.js";

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("validateCreateUser rejette un corps invalide avec le détail des champs", async () => {
  const req = { body: { name: "A", email: "pas-un-email", role: "superadmin" } };
  const res = createResponse();
  let nextCalled = false;

  await validateCreateUser(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.status, 400);
  const fields = res.body.errors.map((error) => error.field).sort();
  assert.deepEqual(fields, ["email", "name", "role"]);
});

test("validateCreateUser normalise un corps valide", async () => {
  const req = { body: { name: "  Alice Martin  ", email: " ALICE@EXAMPLE.COM " } };
  const res = createResponse();
  let nextCalled = false;

  await validateCreateUser(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.body, undefined);
  assert.deepEqual(req.validated.body, {
    name: "Alice Martin",
    email: "alice@example.com",
    role: "user",
  });
});

test("validateUpdateUser rejette un corps invalide", async () => {
  const req = { body: { name: "", email: "invalide" } };
  const res = createResponse();
  let nextCalled = false;

  await validateUpdateUser(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  const fields = res.body.errors.map((error) => error.field).sort();
  assert.deepEqual(fields, ["email", "name"]);
});

test("validateListUsers refuse des paramètres invalides", async () => {
  const req = { query: { role: "superadmin", search: "a".repeat(101) } };
  const res = createResponse();
  let nextCalled = false;

  await validateListUsers(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  const fields = res.body.errors.map((error) => error.field).sort();
  assert.deepEqual(fields, ["role", "search"]);
});

test("validateListUsers ne réassigne pas req.query", async () => {
  const query = Object.freeze({ role: "admin", search: "  alice  " });
  const req = { query };
  const res = createResponse();
  let nextCalled = false;

  await validateListUsers(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.strictEqual(req.query, query);
  assert.deepEqual(req.validated.query, { search: "alice", role: "admin" });
});
