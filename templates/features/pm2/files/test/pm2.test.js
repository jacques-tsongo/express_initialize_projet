import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = require("../ecosystem.config.cjs");

test("ecosystem.config.cjs définit une application PM2 cohérente", () => {
  assert.ok(Array.isArray(config.apps));
  assert.equal(config.apps.length, 1);

  const app = config.apps[0];
  assert.equal(app.script, "src/server.js");
  assert.equal(app.cwd, path.resolve(__dirname, ".."));
  assert.equal(app.exec_mode, "fork");
  assert.equal(app.autorestart, true);
  assert.equal(app.watch, false);
  assert.equal(typeof app.env, "object");
  assert.ok(app.env.NODE_ENV);
  assert.ok(app.env.PORT);
});
