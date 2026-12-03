import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { createApp } from "../app.js";

async function makeRequest(app, pathname) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  const address = server.address();

  try {
    const response = await fetch(
      `http://127.0.0.1:${address.port}${pathname}`,
    );

    return {
      body: await response.text(),
      contentType: response.headers.get("content-type"),
      status: response.status,
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("health returns 503 JSON when the database is not configured", async () => {
  const response = await makeRequest(createApp(), "/api/health");

  assert.equal(response.status, 503);
  assert.match(response.contentType, /^application\/json/);
  assert.deepEqual(JSON.parse(response.body), {
    error: {
      code: "INTERNAL_ERROR",
      message: "Service is temporarily unavailable.",
    },
  });
});

test("health checks the database before returning ok", async () => {
  const queries = [];
  const pool = {
    async execute(sql) {
      queries.push(sql);
      return [[{ result: 1 }], []];
    },
  };

  const response = await makeRequest(createApp({ pool }), "/api/health");

  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { status: "ok" });
  assert.deepEqual(queries, ["SELECT 1"]);
});

test("unknown API routes return a JSON 404", async () => {
  const response = await makeRequest(createApp(), "/api/not-a-route");

  assert.equal(response.status, 404);
  assert.match(response.contentType, /^application\/json/);
  assert.equal(JSON.parse(response.body).error.code, "NOT_FOUND");
});

test("production static serving falls back to the SPA for frontend routes", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "notespace-static-"));
  const html = "<!doctype html><title>Notespace test</title>";

  try {
    await writeFile(path.join(directory, "index.html"), html, "utf8");

    const response = await makeRequest(
      createApp({ clientDistPath: directory }),
      "/notes/example",
    );

    assert.equal(response.status, 200);
    assert.equal(response.body, html);
    assert.match(response.contentType, /^text\/html/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

