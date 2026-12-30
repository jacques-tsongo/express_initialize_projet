import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import supertest from "supertest";
import { generateProject } from "../src/generator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const tmpRoot = path.join(projectRoot, ".tmp");

process.env.NODE_ENV = "test";

async function generateWithValidator(validatorId) {
  fs.mkdirSync(tmpRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(tmpRoot, `validation-${validatorId}-`));
  const targetDir = path.join(base, "mon-projet");
  const result = await generateProject({
    projectName: "mon-projet",
    packageName: "mon-projet",
    targetDir,
    features: [validatorId],
  });
  return { base, targetDir, result };
}

async function assertUsersCrudWithValidator(validatorId, dependencyName, dependencyVersion) {
  const { base, targetDir, result } = await generateWithValidator(validatorId);
  try {
    assert.deepEqual(result.features, [validatorId]);

    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8"));
    assert.equal(pkg.dependencies[dependencyName], dependencyVersion);
    assert.ok(fs.existsSync(path.join(targetDir, "src", "middlewares", "userValidation.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "test", "userValidation.test.js")));

    const routesContent = fs.readFileSync(path.join(targetDir, "src", "routes", "api.js"), "utf-8");
    assert.doesNotMatch(routesContent, /@inject:/);
    assert.match(
      routesContent,
      /import \{\s+validateListUsers,\s+validateCreateUser,\s+validateUpdateUser,\s+\} from "\.\.\/middlewares\/userValidation\.js";/
    );
    assert.match(routesContent, /userValidators\.list\.push\(validateListUsers\);/);
    assert.match(routesContent, /userValidators\.create\.push\(validateCreateUser\);/);
    assert.match(routesContent, /userValidators\.update\.push\(validateUpdateUser\);/);

    const appUrl = pathToFileURL(path.join(targetDir, "src", "app.js")).href;
    const { default: app } = await import(appUrl);
    const request = supertest(app);

    const invalidQuery = await request.get("/api/users").query({ role: "superadmin" });
    assert.equal(invalidQuery.status, 400);
    assert.equal(invalidQuery.body.success, false);
    assert.equal(invalidQuery.body.status, 400);
    assert.ok(invalidQuery.body.errors.some((error) => error.field === "role"));

    const longSearch = await request.get("/api/users").query({ search: "a".repeat(101) });
    assert.equal(longSearch.status, 400);
    assert.ok(longSearch.body.errors.some((error) => error.field === "search"));

    const invalidCreate = await request
      .post("/api/users")
      .send({ name: "A", email: "invalide", role: "root" });
    assert.equal(invalidCreate.status, 400);
    assert.equal(invalidCreate.body.success, false);
    const invalidFields = invalidCreate.body.errors.map((error) => error.field).sort();
    assert.deepEqual(invalidFields, ["email", "name", "role"]);

    const created = await request
      .post("/api/users")
      .send({ name: "  Alice Valide  ", email: "  ALICE.VALIDE@EXAMPLE.COM " });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.name, "Alice Valide");
    assert.equal(created.body.data.email, "alice.valide@example.com");
    assert.equal(created.body.data.role, "user");

    const duplicate = await request
      .post("/api/users")
      .send({ name: "Alice Bis", email: "alice.valide@example.com" });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.status, 409);

    const updated = await request
      .put(`/api/users/${created.body.data.id}`)
      .send({ name: "Alice Modifiee", email: "alice.modifiee@example.com", role: "admin" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.role, "admin");

    const invalidUpdate = await request
      .put(`/api/users/${created.body.data.id}`)
      .send({ name: "", email: "x" });
    assert.equal(invalidUpdate.status, 400);
    assert.ok(invalidUpdate.body.errors.length >= 2);

    const list = await request.get("/api/users").query({ search: "modifiee", role: "admin" });
    assert.equal(list.status, 200);
    assert.deepEqual(
      list.body.data.map((user) => user.id),
      [created.body.data.id]
    );

    const removed = await request.delete(`/api/users/${created.body.data.id}`);
    assert.equal(removed.status, 204);

    const afterDelete = await request.get(`/api/users/${created.body.data.id}`);
    assert.equal(afterDelete.status, 404);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
}

test("la feature zod ajoute une validation fonctionnelle sur les routes users", async () => {
  await assertUsersCrudWithValidator("zod", "zod", "^4.6.7");
});

test("la feature express-validator ajoute une validation fonctionnelle sur les routes users", async () => {
  await assertUsersCrudWithValidator("express-validator", "express-validator", "^7.3.2");
});
