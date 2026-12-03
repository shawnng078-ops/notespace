import express from "express";

import { HttpError } from "../middleware/errors.js";
import { parseNoteId, validateNoteInput } from "../validation.js";

function notFoundError() {
  return new HttpError(404, "NOT_FOUND", "Note not found.");
}

export function createNotesRouter(repository) {
  const router = express.Router();

  router.use((_request, _response, next) => {
    if (!repository) {
      return next(
        new HttpError(503, "INTERNAL_ERROR", "Service is temporarily unavailable."),
      );
    }

    return next();
  });

  router.get("/", async (_request, response) => {
    const notes = await repository.listNotes();
    response.status(200).json({ notes });
  });

  router.get("/:id", async (request, response) => {
    const id = parseNoteId(request.params.id);
    const note = await repository.getNoteById(id);

    if (!note) {
      throw notFoundError();
    }

    response.status(200).json({ note });
  });

  router.post("/", async (request, response) => {
    const input = validateNoteInput(request.body);
    const note = await repository.createNote(input);
    response.status(201).json({ note });
  });

  router.put("/:id", async (request, response) => {
    const id = parseNoteId(request.params.id);
    const input = validateNoteInput(request.body, { requireContent: true });
    const note = await repository.updateNote(id, input);

    if (!note) {
      throw notFoundError();
    }

    response.status(200).json({ note });
  });

  router.delete("/:id", async (request, response) => {
    const id = parseNoteId(request.params.id);
    const deleted = await repository.deleteNote(id);

    if (!deleted) {
      throw notFoundError();
    }

    response.status(204).send();
  });

  return router;
}

