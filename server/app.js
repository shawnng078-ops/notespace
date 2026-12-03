import { existsSync } from "node:fs";
import path from "node:path";

import express from "express";

import { errorHandler } from "./middleware/errors.js";
import { createNotesRepository } from "./notesRepository.js";
import { createNotesRouter } from "./routes/notes.js";

export function createApp({
  pool = null,
  notesRepository = pool ? createNotesRepository(pool) : null,
  clientDistPath = null,
} = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", async (_request, response) => {
    if (!pool) {
      return response.status(503).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Service is temporarily unavailable.",
        },
      });
    }

    try {
      await pool.execute("SELECT 1");
      return response.status(200).json({ status: "ok" });
    } catch (error) {
      console.error("Database health check failed.", error);
      return response.status(503).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Service is temporarily unavailable.",
        },
      });
    }
  });

  app.use("/api/notes", createNotesRouter(notesRepository));

  app.use("/api", (request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "API endpoint not found.",
      },
    });
  });

  if (clientDistPath && existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/.*/, (request, response) => {
      response.sendFile(path.join(clientDistPath, "index.html"));
    });
  }

  app.use(errorHandler);

  return app;
}

