import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import uploadRoutes from "../src/routes/upload.js";

const app = express();
app.use("/api", uploadRoutes);
const request = supertest(app);
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test("POST /api/upload accepte une image PNG", async () => {
  const response = await request
    .post("/api/upload")
    .attach("file", PNG_BYTES, { filename: "pixel.png", contentType: "image/png" });
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.filename, "pixel.png");
  assert.equal(response.body.data.mimetype, "image/png");
  assert.equal(response.body.data.size, PNG_BYTES.length);
});

test("POST /api/upload refuse un type de fichier non autorisé (400)", async () => {
  const response = await request
    .post("/api/upload")
    .attach("file", Buffer.from("hello"), { filename: "note.txt", contentType: "text/plain" });
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 400);
  assert.equal(response.body.code, "UNSUPPORTED_FILE_TYPE");
});

test("POST /api/upload refuse un fichier trop volumineux (413)", async () => {
  const response = await request
    .post("/api/upload")
    .attach("file", Buffer.alloc(5 * 1024 * 1024 + 1), {
      filename: "grand.png",
      contentType: "image/png",
    });
  assert.equal(response.status, 413);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 413);
  assert.equal(response.body.code, "LIMIT_FILE_SIZE");
});

test("POST /api/upload sans fichier renvoie une erreur JSON (400)", async () => {
  const response = await request.post("/api/upload");
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.status, 400);
  assert.equal(response.body.code, "FILE_REQUIRED");
});
