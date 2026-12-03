import path from "node:path";
import { fileURLToPath } from "node:url";

import { createApp } from "./app.js";
import { getPort } from "./config.js";
import { createPoolFromEnvironment, verifyDatabase } from "./db.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const clientDistPath = path.resolve(currentDirectory, "../client/dist");
const port = getPort();
const { pool, missing } = createPoolFromEnvironment();
let server;
let shuttingDown = false;

async function start() {
  if (!pool) {
    throw new Error(
      `Database configuration is incomplete. Missing: ${missing.join(", ")}.`,
    );
  }

  await verifyDatabase(pool);

  const app = createApp({
    pool,
    clientDistPath: process.env.NODE_ENV === "production" ? clientDistPath : null,
  });

  server = app.listen(port, "0.0.0.0", () => {
    console.log(`Notespace server listening on http://127.0.0.1:${port}`);
  });
}

async function shutDown(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log(`Received ${signal}; shutting down.`);

  if (!server) {
    if (pool) {
      await pool.end();
    }

    process.exit(0);
  }

  server.close(async () => {
    if (pool) {
      await pool.end();
    }

    process.exit(0);
  });
}

process.on("SIGINT", () => shutDown("SIGINT"));
process.on("SIGTERM", () => shutDown("SIGTERM"));

start().catch(async (error) => {
  console.error("Notespace could not start:", error.message);

  if (pool) {
    await pool.end();
  }

  process.exitCode = 1;
});

