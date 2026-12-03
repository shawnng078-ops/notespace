import assert from "node:assert/strict";
import test from "node:test";

import { useNotes } from "../src/composables/useNotes.js";

function note(id, updatedAt) {
  return {
    id,
    title: `Note ${id}`,
    content: "",
    createdAt: updatedAt,
    updatedAt,
  };
}

test("loadNotes sorts notes and exposes loading errors", async () => {
  const composable = useNotes({
    async listNotes() {
      return [
        note(1, "2026-01-01T00:00:00.000Z"),
        note(2, "2026-01-02T00:00:00.000Z"),
      ];
    },
  });

  assert.equal(await composable.loadNotes(), true);
  assert.deepEqual(
    composable.notes.value.map((item) => item.id),
    [2, 1],
  );
  assert.equal(composable.loadError.value, "");

  const failed = useNotes({
    async listNotes() {
      throw new Error("Could not load notes.");
    },
  });

  assert.equal(await failed.loadNotes(), false);
  assert.equal(failed.loadError.value, "Could not load notes.");
});

test("create and update keep the newest note first", async () => {
  const created = note(2, "2026-01-02T00:00:00.000Z");
  const updated = {
    ...note(1, "2026-01-03T00:00:00.000Z"),
    title: "Updated",
  };
  const composable = useNotes({
    async listNotes() {
      return [note(1, "2026-01-01T00:00:00.000Z")];
    },
    async createNote() {
      return created;
    },
    async updateNote() {
      return updated;
    },
  });

  await composable.loadNotes();
  await composable.createNote({ title: "Created", content: "" });
  assert.deepEqual(
    composable.notes.value.map((item) => item.id),
    [2, 1],
  );

  await composable.updateNote(1, { title: "Updated", content: "" });
  assert.deepEqual(
    composable.notes.value.map((item) => item.id),
    [1, 2],
  );
  assert.equal(composable.notes.value[0].title, "Updated");
});

test("delete waits for API success before removing the note", async () => {
  let resolveDelete;
  const deleteRequest = new Promise((resolve) => {
    resolveDelete = resolve;
  });
  const composable = useNotes({
    async listNotes() {
      return [note(1, "2026-01-01T00:00:00.000Z")];
    },
    async deleteNote() {
      await deleteRequest;
    },
  });

  await composable.loadNotes();
  const pendingDelete = composable.deleteNote(1);

  assert.equal(composable.notes.value.length, 1);
  assert.equal(composable.deletingId.value, 1);

  resolveDelete();
  await pendingDelete;

  assert.equal(composable.notes.value.length, 0);
  assert.equal(composable.deletingId.value, null);
});

test("failed delete keeps the note visible", async () => {
  const composable = useNotes({
    async listNotes() {
      return [note(1, "2026-01-01T00:00:00.000Z")];
    },
    async deleteNote() {
      throw new Error("Delete failed.");
    },
  });

  await composable.loadNotes();
  await assert.rejects(() => composable.deleteNote(1), /Delete failed/);
  assert.equal(composable.notes.value.length, 1);
  assert.equal(composable.deletingId.value, null);
});

