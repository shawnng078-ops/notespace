import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

import { createApp } from "../app.js";
import { createPoolFromEnvironment, verifyDatabase } from "../db.js";

const TEST_VARIABLES = [
  "TEST_DB_HOST",
  "TEST_DB_PORT",
  "TEST_DB_USER",
  "TEST_DB_PASSWORD",
  "TEST_DB_NAME",
];

const configuredVariables = TEST_VARIABLES.filter(
  (name) => typeof process.env[name] === "string" && process.env[name] !== "",
);
const missingVariables = TEST_VARIABLES.filter(
  (name) => !configuredVariables.includes(name),
);
const hasCompleteConfiguration = missingVariables.length === 0;
const hasPartialConfiguration =
  configuredVariables.length > 0 && !hasCompleteConfiguration;

function testDatabaseEnvironment() {
  return {
    DB_HOST: process.env.TEST_DB_HOST,
    DB_PORT: process.env.TEST_DB_PORT,
    DB_USER: process.env.TEST_DB_USER,
    DB_PASSWORD: process.env.TEST_DB_PASSWORD,
    DB_NAME: process.env.TEST_DB_NAME,
    DB_ALLOW_PUBLIC_KEY_RETRIEVAL:
      process.env.TEST_DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
    NODE_ENV: "test",
  };
}

async function makeRequest(app, pathname, { method = "GET", body } = {}) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  const address = server.address();
  const options = { method, headers: {} };

  if (body !== undefined) {
    options.headers["content-type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(
      `http://127.0.0.1:${address.port}${pathname}`,
      options,
    );
    const text = await response.text();

    return {
      body: text === "" ? null : JSON.parse(text),
      status: response.status,
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

if (hasPartialConfiguration) {
  test("test database configuration is complete", () => {
    assert.fail(
      `Test database configuration is incomplete. Missing: ${missingVariables.join(", ")}.`,
    );
  });
}

test(
  "MySQL persists CRUD data across connection-pool restarts",
  {
    skip: !hasCompleteConfiguration
      ? "TEST_DB_* variables are not configured yet."
      : false,
  },
  async () => {
    assert.equal(
      process.env.TEST_DB_NAME,
      "notespace_test",
      "Refusing to clean data unless TEST_DB_NAME is exactly notespace_test.",
    );

    let { pool } = createPoolFromEnvironment(testDatabaseEnvironment());

    try {
      await verifyDatabase(pool);
      await pool.execute("DELETE FROM notes");

      let app = createApp({ pool });
      const dangerousContent =
        "'); DROP TABLE notes; --\n<script>alert('plain text')</script>";

      const first = await makeRequest(app, "/api/notes", {
        method: "POST",
        body: { title: "First", content: dangerousContent },
      });
      assert.equal(first.status, 201);
      assert.equal(first.body.note.content, dangerousContent);

      const second = await makeRequest(app, "/api/notes", {
        method: "POST",
        body: { title: "Second", content: "Another note" },
      });
      assert.equal(second.status, 201);

      await new Promise((resolve) => setTimeout(resolve, 5));

      const updated = await makeRequest(
        app,
        `/api/notes/${first.body.note.id}`,
        {
          method: "PUT",
          body: { title: "First updated", content: dangerousContent },
        },
      );
      assert.equal(updated.status, 200);
      assert.equal(updated.body.note.createdAt, first.body.note.createdAt);
      assert.notEqual(updated.body.note.updatedAt, first.body.note.updatedAt);

      const sorted = await makeRequest(app, "/api/notes");
      assert.deepEqual(
        sorted.body.notes.map((note) => note.id),
        [first.body.note.id, second.body.note.id],
      );

      await pool.end();

      ({ pool } = createPoolFromEnvironment(testDatabaseEnvironment()));
      await verifyDatabase(pool);
      app = createApp({ pool });

      const persisted = await makeRequest(
        app,
        `/api/notes/${first.body.note.id}`,
      );
      assert.equal(persisted.status, 200);
      assert.equal(persisted.body.note.title, "First updated");
      assert.equal(persisted.body.note.content, dangerousContent);

      const deleted = await makeRequest(
        app,
        `/api/notes/${first.body.note.id}`,
        { method: "DELETE" },
      );
      assert.equal(deleted.status, 204);

      const missing = await makeRequest(
        app,
        `/api/notes/${first.body.note.id}`,
      );
      assert.equal(missing.status, 404);
    } finally {
      if (pool) {
        await pool.execute("DELETE FROM notes");
        await pool.end();
      }
    }
  },
);

