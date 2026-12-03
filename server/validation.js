import { HttpError } from "./middleware/errors.js";

export const TITLE_MAX_LENGTH = 120;
export const CONTENT_MAX_LENGTH = 20_000;
export const MYSQL_UNSIGNED_INT_MAX = 4_294_967_295;

const NOTE_FIELDS = new Set(["title", "content"]);

function validationError(message) {
  return new HttpError(400, "VALIDATION_ERROR", message);
}

export function parseNoteId(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new HttpError(400, "INVALID_ID", "Note ID must be a positive integer.");
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id > MYSQL_UNSIGNED_INT_MAX) {
    throw new HttpError(400, "INVALID_ID", "Note ID is outside the supported range.");
  }

  return id;
}

export function validateNoteInput(body, { requireContent = false } = {}) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw validationError("Request body must be a JSON object.");
  }

  const unsupportedFields = Object.keys(body).filter(
    (field) => !NOTE_FIELDS.has(field),
  );

  if (unsupportedFields.length > 0) {
    throw validationError(
      `Unsupported field: ${unsupportedFields.sort().join(", ")}.`,
    );
  }

  if (typeof body.title !== "string") {
    throw validationError("Title must be a string.");
  }

  const title = body.title.trim();

  if (title.length === 0) {
    throw validationError("Title is required.");
  }

  if (title.length > TITLE_MAX_LENGTH) {
    throw validationError(`Title must be ${TITLE_MAX_LENGTH} characters or fewer.`);
  }

  if (requireContent && !("content" in body)) {
    throw validationError("Content is required when updating a note.");
  }

  const content = body.content === undefined ? "" : body.content;

  if (typeof content !== "string") {
    throw validationError("Content must be a string.");
  }

  if (content.length > CONTENT_MAX_LENGTH) {
    throw validationError(
      `Content must be ${CONTENT_MAX_LENGTH.toLocaleString("en-US")} characters or fewer.`,
    );
  }

  return { title, content };
}

