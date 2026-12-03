import assert from "node:assert/strict";
import test from "node:test";

import { ApiError, createNotesApi } from "../src/services/notesApi.js";

test("listNotes unwraps the API response", async () => {
  const expected = [{ id: 1, title: "One" }];
  const api = createNotesApi(async (path, options) => {
    assert.equal(path, "/api/notes");
    assert.equal(options.method, "GET");
    return Response.json({ notes: expected });
  });

  assert.deepEqual(await api.listNotes(), expected);
});

test("createNote sends JSON and unwraps the note", async () => {
  const input = { title: "New", content: "Text" };
  const api = createNotesApi(async (path, options) => {
    assert.equal(path, "/api/notes");
    assert.equal(options.method, "POST");
    assert.equal(options.headers["content-type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), input);
    return Response.json({ note: { id: 7, ...input } }, { status: 201 });
  });

  assert.deepEqual(await api.createNote(input), { id: 7, ...input });
});

test("deleteNote accepts a 204 response without parsing JSON", async () => {
  const api = createNotesApi(async (path, options) => {
    assert.equal(path, "/api/notes/9");
    assert.equal(options.method, "DELETE");
    return new Response(null, { status: 204 });
  });

  await assert.doesNotReject(() => api.deleteNote(9));
});

test("API errors preserve the server message and code", async () => {
  const api = createNotesApi(async () =>
    Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Title is required." } },
      { status: 400 },
    ),
  );

  await assert.rejects(
    () => api.createNote({ title: "", content: "" }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, "VALIDATION_ERROR");
      assert.equal(error.message, "Title is required.");
      return true;
    },
  );
});

test("network failures become useful API errors", async () => {
  const api = createNotesApi(async () => {
    throw new TypeError("fetch failed");
  });

  await assert.rejects(
    () => api.listNotes(),
    /Unable to reach Notespace\. Check your connection and try again\./,
  );
});

test("non-JSON success responses are rejected", async () => {
  const api = createNotesApi(async () =>
    new Response("not json", {
      status: 200,
      headers: { "content-type": "text/html" },
    }),
  );

  await assert.rejects(
    () => api.listNotes(),
    /The server returned an unexpected response\./,
  );
});

