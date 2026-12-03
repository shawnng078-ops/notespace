import assert from "node:assert/strict";
import test from "node:test";

import { getDatabaseSettings } from "../config.js";

const baseEnvironment = {
  DB_HOST: "127.0.0.1",
  DB_PORT: "3306",
  DB_USER: "notespace_app",
  DB_PASSWORD: "not-a-real-password",
  DB_NAME: "notespace",
};

test("public-key retrieval is disabled by default", () => {
  const { config } = getDatabaseSettings(baseEnvironment);
  assert.equal(config.allowPublicKeyRetrieval, false);
});

test("public-key retrieval can be enabled for local development", () => {
  const { config } = getDatabaseSettings({
    ...baseEnvironment,
    DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "true",
    NODE_ENV: "development",
  });

  assert.equal(config.allowPublicKeyRetrieval, true);
});

test("public-key retrieval is rejected for a remote host", () => {
  assert.throws(
    () =>
      getDatabaseSettings({
        ...baseEnvironment,
        DB_HOST: "database.example.com",
        DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "true",
      }),
    /only be enabled for a loopback host or an identified Railway private database/,
  );
});

test("public-key retrieval is rejected for loopback production", () => {
  assert.throws(
    () =>
      getDatabaseSettings({
        ...baseEnvironment,
        DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "true",
        NODE_ENV: "production",
      }),
    /in production requires an identified Railway private database/,
  );
});

test("public-key retrieval requires Railway environment identity", () => {
  assert.throws(
    () =>
      getDatabaseSettings({
        ...baseEnvironment,
        DB_HOST: "mysql.railway.internal",
        DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "true",
        NODE_ENV: "production",
      }),
    /only be enabled for a loopback host or an identified Railway private database/,
  );
});

test("public-key retrieval supports an identified Railway private database", () => {
  const { config } = getDatabaseSettings({
    ...baseEnvironment,
    DB_HOST: "mysql.railway.internal",
    DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "true",
    NODE_ENV: "production",
    RAILWAY_ENVIRONMENT_ID: "railway-environment-id",
  });

  assert.equal(config.allowPublicKeyRetrieval, true);
});

test("Railway identity does not permit a public database host", () => {
  assert.throws(
    () =>
      getDatabaseSettings({
        ...baseEnvironment,
        DB_HOST: "mysql.example.com",
        DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "true",
        NODE_ENV: "production",
        RAILWAY_ENVIRONMENT_ID: "railway-environment-id",
      }),
    /only be enabled for a loopback host or an identified Railway private database/,
  );
});

test("invalid boolean configuration is rejected", () => {
  assert.throws(
    () =>
      getDatabaseSettings({
        ...baseEnvironment,
        DB_ALLOW_PUBLIC_KEY_RETRIEVAL: "yes",
      }),
    /must be either true or false/,
  );
});
