import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import supertest from "supertest";
// @inject:user-test-cleanup

process.env.NODE_ENV = "test";

const { default: app } = await import("../src/app.js");
const request = supertest(app);

const runId = randomUUID().slice(0, 8);
let sequence = 0;

function uniqueEmail(prefix = "user") {
  sequence += 1;
  return `${prefix}.${runId}.${sequence}@example.com`;
}

async function createUser(overrides = {}) {
  const payload = {
    name: "Alice Martin",
    email: uniqueEmail(),
    role: "user",
    ...overrides,
  };
  const response = await request.post("/api/users").send(payload);
  assert.equal(response.status, 201, `Création impossible : ${response.text}`);
  return response.body.data;
}

test("GET /api/users renvoie la liste des utilisateurs", async () => {
  const first = await createUser();
  const second = await createUser({ name: "Bruno Dupont", role: "admin" });

  const response = await request.get("/api/users");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.count, response.body.data.length);
  const ids = response.body.data.map((user) => user.id);
  assert.ok(ids.includes(first.id));
  assert.ok(ids.includes(second.id));
});

test("GET /api/users filtre par recherche et par rôle", async () => {
  const searchToken = `recherche${runId}`;
  const admin = await createUser({
    name: `Zoe Admin ${searchToken}`,
    email: uniqueEmail("zoe.recherche"),
    role: "admin",
  });
  const member = await createUser({
    name: `Zoe Membre ${searchToken}`,
    email: uniqueEmail("zoe.recherche"),
    role: "user",
  });

  const searchResponse = await request.get("/api/users").query({ search: searchToken });
  assert.equal(searchResponse.status, 200);
  const searchIds = searchResponse.body.data.map((user) => user.id);
  assert.ok(searchIds.includes(admin.id));
  assert.ok(searchIds.includes(member.id));

  const filterResponse = await request
    .get("/api/users")
    .query({ search: searchToken, role: "admin" });
  assert.equal(filterResponse.status, 200);
  assert.deepEqual(
    filterResponse.body.data.map((user) => user.id),
    [admin.id]
  );
  assert.ok(filterResponse.body.data.every((user) => user.role === "admin"));
});

test("GET /api/users/:id renvoie un utilisateur", async () => {
  const created = await createUser({ name: "Chloe Bernard", email: uniqueEmail("chloe") });

  const response = await request.get(`/api/users/${created.id}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.deepEqual(response.body.data, created);
});

test("GET /api/users/:id renvoie 404 si l'utilisateur n'existe pas", async () => {
  const response = await request.get("/api/users/00000000-0000-0000-0000-000000000000");
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 404);
  assert.equal(response.body.message, "Utilisateur introuvable.");
});

test("POST /api/users crée un utilisateur (201)", async () => {
  const email = uniqueEmail("creation");
  const response = await request
    .post("/api/users")
    .send({ name: "  David Leroy  ", email: `  ${email.toUpperCase()}  ` });
  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.match(response.body.data.id, /^[0-9a-f-]{36}$/);
  assert.equal(response.body.data.name, "David Leroy");
  assert.equal(response.body.data.email, email);
  assert.equal(response.body.data.role, "user");

  const adminResponse = await request
    .post("/api/users")
    .send({ name: "Emma Admin", email: uniqueEmail("admin"), role: "admin" });
  assert.equal(adminResponse.status, 201);
  assert.equal(adminResponse.body.data.role, "admin");
});

test("POST /api/users refuse des données invalides (400)", async () => {
  const missingName = await request
    .post("/api/users")
    .send({ email: uniqueEmail("sans-nom") });
  assert.equal(missingName.status, 400);
  assert.equal(missingName.body.success, false);
  assert.equal(missingName.body.status, 400);
  assert.ok(Array.isArray(missingName.body.errors));
  assert.ok(missingName.body.errors.some((error) => error.field === "name"));

  const invalidEmail = await request
    .post("/api/users")
    .send({ name: "Fatou Diallo", email: "pas-un-email" });
  assert.equal(invalidEmail.status, 400);
  assert.equal(invalidEmail.body.success, false);
  assert.ok(invalidEmail.body.errors.some((error) => error.field === "email"));

  const invalidRole = await request
    .post("/api/users")
    .send({ name: "Fatou Diallo", email: uniqueEmail("role"), role: "superadmin" });
  assert.equal(invalidRole.status, 400);
  assert.equal(invalidRole.body.success, false);
  assert.ok(invalidRole.body.errors.some((error) => error.field === "role"));
});

test("POST /api/users refuse un e-mail déjà utilisé (409)", async () => {
  const existing = await createUser({ name: "Grace Petit", email: uniqueEmail("doublon") });
  const response = await request
    .post("/api/users")
    .send({ name: "Autre Personne", email: existing.email.toUpperCase() });
  assert.equal(response.status, 409);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 409);
  assert.match(response.body.message, /existe déjà/);
});

test("PUT /api/users/:id met à jour un utilisateur (200)", async () => {
  const created = await createUser({ name: "Hugo Moreau", email: uniqueEmail("hugo") });
  const newEmail = uniqueEmail("hugo.maj");
  const response = await request
    .put(`/api/users/${created.id}`)
    .send({ name: "Hugo Moreau Junior", email: newEmail, role: "admin" });
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.id, created.id);
  assert.equal(response.body.data.name, "Hugo Moreau Junior");
  assert.equal(response.body.data.email, newEmail);
  assert.equal(response.body.data.role, "admin");

  const sameEmail = await request
    .put(`/api/users/${created.id}`)
    .send({ name: "Hugo Moreau Junior", email: newEmail, role: "user" });
  assert.equal(sameEmail.status, 200);
  assert.equal(sameEmail.body.data.role, "user");
});

test("PUT /api/users/:id renvoie 404 si l'utilisateur n'existe pas", async () => {
  const response = await request
    .put("/api/users/00000000-0000-0000-0000-000000000000")
    .send({ name: "Inconnu Partout", email: uniqueEmail("inconnu") });
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 404);
});

test("PUT /api/users/:id refuse des données invalides (400)", async () => {
  const created = await createUser({ name: "Ines Robert", email: uniqueEmail("ines") });
  const response = await request
    .put(`/api/users/${created.id}`)
    .send({ name: "I", email: "invalide", role: "racine" });
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 400);
  const fields = response.body.errors.map((error) => error.field);
  assert.ok(fields.includes("name"));
  assert.ok(fields.includes("email"));
  assert.ok(fields.includes("role"));
});

test("PUT /api/users/:id refuse un e-mail déjà utilisé (409)", async () => {
  const first = await createUser({ name: "Jules Fontaine", email: uniqueEmail("jules") });
  const second = await createUser({ name: "Julie Fontaine", email: uniqueEmail("julie") });

  const response = await request
    .put(`/api/users/${second.id}`)
    .send({ name: second.name, email: first.email });
  assert.equal(response.status, 409);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 409);
  assert.match(response.body.message, /existe déjà/);
});

test("DELETE /api/users/:id supprime un utilisateur (204)", async () => {
  const created = await createUser({ name: "Karim Benali", email: uniqueEmail("karim") });

  const response = await request.delete(`/api/users/${created.id}`);
  assert.equal(response.status, 204);
  assert.equal(response.text, "");

  const afterDelete = await request.get(`/api/users/${created.id}`);
  assert.equal(afterDelete.status, 404);
});

test("DELETE /api/users/:id renvoie 404 si l'utilisateur n'existe pas", async () => {
  const response = await request.delete("/api/users/00000000-0000-0000-0000-000000000000");
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 404);
});
