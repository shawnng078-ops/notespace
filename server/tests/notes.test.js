import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

import { createApp } from "../app.js";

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
      contentType: response.headers.get("content-type"),
      status: response.status,
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function createMemoryRepository() {
  const notes = [];
  let nextId = 1;
  let clock = 0;

  function timestamp() {
    const value = new Date(Date.UTC(2026, 0, 1, 0, 0, clock));
    clock += 1;
    return value.toISOString();
  }

  function copy(note) {
    return note ? { ...note } : null;
  }

  return {
    async listNotes() {
      return notes
        .toSorted((left, right) => {
          const dateOrder = right.updatedAt.localeCompare(left.updatedAt);
          return dateOrder === 0 ? right.id - left.id : dateOrder;
        })
        .map(copy);
    },

    async getNoteById(id) {
      return copy(notes.find((note) => note.id === id));
    },

    async createNote(input) {
      const now = timestamp();
      const note = {
        id: nextId,
        ...input,
        createdAt: now,
        updatedAt: now,
      };

      nextId += 1;
      notes.push(note);
      return copy(note);
    },

    async updateNote(id, input) {
      const note = notes.find((candidate) => candidate.id === id);

      if (!note) {
        return null;
      }

      Object.assign(note, input, { updatedAt: timestamp() });
      return copy(note);
    },

    async deleteNote(id) {
      const index = notes.findIndex((note) => note.id === id);

      if (index === -1) {
        return false;
      }

      notes.splice(index, 1);
      return true;
    },
  };
}

test("note CRUD follows the REST contract", async () => {
  const app = createApp({ notesRepository: createMemoryRepository() });

  const emptyList = await makeRequest(app, "/api/notes");
  assert.equal(emptyList.status, 200);
  assert.deepEqual(emptyList.body, { notes: [] });

  const created = await makeRequest(app, "/api/notes", {
    method: "POST",
    body: { title: "  First note  " },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.note.id, 1);
  assert.equal(created.body.note.title, "First note");
  assert.equal(created.body.note.content, "");

  const fetched = await makeRequest(app, "/api/notes/1");
  assert.equal(fetched.status, 200);
  assert.deepEqual(fetched.body.note, created.body.note);

  const updated = await makeRequest(app, "/api/notes/1", {
    method: "PUT",
    body: { title: "Updated note", content: "Line one\nLine two" },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.note.createdAt, created.body.note.createdAt);
  assert.notEqual(updated.body.note.updatedAt, created.body.note.updatedAt);
  assert.equal(updated.body.note.content, "Line one\nLine two");

  const deleted = await makeRequest(app, "/api/notes/1", {
    method: "DELETE",
  });
  assert.equal(deleted.status, 204);
  assert.equal(deleted.body, null);

  const missing = await makeRequest(app, "/api/notes/1");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, "NOT_FOUND");
});

test("notes are listed by most recently updated first", async () => {
  const app = createApp({ notesRepository: createMemoryRepository() });

  await makeRequest(app, "/api/notes", {
    method: "POST",
    body: { title: "Older", content: "" },
  });
  await makeRequest(app, "/api/notes", {
    method: "POST",
    body: { title: "Newer", content: "" },
  });
  await makeRequest(app, "/api/notes/1", {
    method: "PUT",
    body: { title: "Older, now updated", content: "" },
  });

  const response = await makeRequest(app, "/api/notes");
  assert.deepEqual(
    response.body.notes.map((note) => note.id),
    [1, 2],
  );
});

test("validation rejects unsupported note input", async (context) => {
  const cases = [
    {
      name: "non-object body",
      body: [],
      message: "Request body must be a JSON object.",
    },
    {
      name: "missing title",
      body: {},
      message: "Title must be a string.",
    },
    {
      name: "blank title",
      body: { title: "   " },
      message: "Title is required.",
    },
    {
      name: "long title",
      body: { title: "a".repeat(121) },
      message: "Title must be 120 characters or fewer.",
    },
    {
      name: "non-string content",
      body: { title: "Valid", content: ["not", "text"] },
      message: "Content must be a string.",
    },
    {
      name: "null content",
      body: { title: "Valid", content: null },
      message: "Content must be a string.",
    },
    {
      name: "long content",
      body: { title: "Valid", content: "a".repeat(20_001) },
      message: "Content must be 20,000 characters or fewer.",
    },
    {
      name: "unsupported field",
      body: { title: "Valid", content: "", pinned: true },
      message: "Unsupported field: pinned.",
    },
  ];

  for (const testCase of cases) {
    await context.test(testCase.name, async () => {
      const app = createApp({ notesRepository: createMemoryRepository() });
      const response = await makeRequest(app, "/api/notes", {
        method: "POST",
        body: testCase.body,
      });

      assert.equal(response.status, 400);
      assert.equal(response.body.error.code, "VALIDATION_ERROR");
      assert.equal(response.body.error.message, testCase.message);
    });
  }

  await context.test("PUT requires content", async () => {
    const app = createApp({ notesRepository: createMemoryRepository() });
    const response = await makeRequest(app, "/api/notes/1", {
      method: "PUT",
      body: { title: "Valid" },
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, "VALIDATION_ERROR");
    assert.equal(
      response.body.error.message,
      "Content is required when updating a note.",
    );
  });
});

test("invalid and missing note IDs are distinguished", async () => {
  const app = createApp({ notesRepository: createMemoryRepository() });

  for (const value of ["abc", "0", "-1", "4294967296"]) {
    const response = await makeRequest(app, `/api/notes/${value}`);
    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, "INVALID_ID");
  }

  const missing = await makeRequest(app, "/api/notes/999");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, "NOT_FOUND");
});

test("SQL-looking and HTML-like content remains plain text data", async () => {
  const app = createApp({ notesRepository: createMemoryRepository() });
  const content = "'); DROP TABLE notes; --\n<script>alert('no')</script>";

  const response = await makeRequest(app, "/api/notes", {
    method: "POST",
    body: { title: "Plain text", content },
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.note.content, content);
});

test("oversized JSON receives 413", async () => {
  const app = createApp({ notesRepository: createMemoryRepository() });
  const response = await makeRequest(app, "/api/notes", {
    method: "POST",
    body: { title: "Too large", content: "a".repeat(300_000) },
  });

  assert.equal(response.status, 413);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
});

