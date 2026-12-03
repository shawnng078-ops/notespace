import assert from "node:assert/strict";
import test from "node:test";

import { filterNotes } from "../src/utils/filterNotes.js";

const notes = [
  { id: 1, title: "Project Ideas", content: "Build a quiet note app" },
  { id: 2, title: "Shopping", content: "Coffee and cardamom" },
];

test("empty search preserves the original collection", () => {
  assert.equal(filterNotes(notes, "   "), notes);
});

test("search matches titles without case sensitivity", () => {
  assert.deepEqual(
    filterNotes(notes, "  PROJECT  ").map((note) => note.id),
    [1],
  );
});

test("search matches note content", () => {
  assert.deepEqual(
    filterNotes(notes, "cardamom").map((note) => note.id),
    [2],
  );
});

test("search returns an empty collection when nothing matches", () => {
  assert.deepEqual(filterNotes(notes, "missing"), []);
});

test("search does not mutate the source collection", () => {
  const snapshot = structuredClone(notes);
  filterNotes(notes, "coffee");
  assert.deepEqual(notes, snapshot);
});

