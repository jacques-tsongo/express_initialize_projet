import test from "node:test";
import assert from "node:assert/strict";
import { loadEnv } from "../src/config/env.js";

test("loadEnv applique des valeurs par défaut", () => {
  const env = loadEnv({});
  assert.equal(env.appName, "My Express Application");
  assert.equal(env.nodeEnv, "development");
  assert.equal(env.port, 3000);
  assert.deepEqual(env.corsOrigins, ["http://localhost:3000"]);
  assert.equal(env.isProduction, false);
  assert.equal(env.isTest, false);
  assert.equal(env.logLevel, "debug");
});

test("loadEnv lit et normalise les variables fournies", () => {
  const env = loadEnv({
    APP_NAME: "  Mon application  ",
    NODE_ENV: "production",
    PORT: " 4000 ",
    CORS_ORIGINS: "http://localhost:4000, https://example.com,http://localhost:4000",
  });
  assert.equal(env.appName, "Mon application");
  assert.equal(env.nodeEnv, "production");
  assert.equal(env.port, 4000);
  assert.deepEqual(env.corsOrigins, ["http://localhost:4000", "https://example.com"]);
  assert.equal(env.isProduction, true);
  assert.equal(env.logLevel, "info");
});

test("loadEnv passe en mode silencieux en test", () => {
  const env = loadEnv({ NODE_ENV: "test" });
  assert.equal(env.isTest, true);
  assert.equal(env.isProduction, false);
  assert.equal(env.logLevel, "silent");
});

test("loadEnv refuse un PORT invalide", () => {
  for (const port of ["abc", "0", "-1", "65536", "3000.5"]) {
    assert.throws(() => loadEnv({ PORT: port }), /PORT doit être un entier entre 1 et 65535/);
  }
});

test("loadEnv refuse un NODE_ENV inconnu", () => {
  assert.throws(
    () => loadEnv({ NODE_ENV: "staging" }),
    /NODE_ENV doit valoir development, test ou production/
  );
});

test("loadEnv refuse des origines CORS invalides", () => {
  assert.throws(
    () => loadEnv({ CORS_ORIGINS: "localhost:3000" }),
    /L'origine "localhost:3000" de CORS_ORIGINS doit commencer par http:\/\/ ou https:\/\//
  );
  assert.throws(
    () => loadEnv({ CORS_ORIGINS: "http://" }),
    /L'origine "http:\/\/" de CORS_ORIGINS est invalide/
  );
  assert.throws(
    () => loadEnv({ CORS_ORIGINS: "http://localhost:3000/" }),
    /doit être une origine complète sans chemin ni slash final/
  );
  assert.throws(
    () => loadEnv({ CORS_ORIGINS: "http://example.com/api" }),
    /doit être une origine complète sans chemin ni slash final/
  );
  assert.throws(
    () => loadEnv({ CORS_ORIGINS: "ftp://example.com" }),
    /doit commencer par http:\/\/ ou https:\/\//
  );
});

test("loadEnv signale toutes les erreurs de configuration", () => {
  assert.throws(
    () => loadEnv({ PORT: "abc", NODE_ENV: "staging", CORS_ORIGINS: "nimporte-quoi" }),
    (error) => {
      assert.match(error.message, /Configuration invalide/);
      assert.match(error.message, /PORT/);
      assert.match(error.message, /NODE_ENV/);
      assert.match(error.message, /CORS_ORIGINS/);
      return true;
    }
  );
});
