import { ref } from "vue";

import { notesApi } from "../services/notesApi.js";

function sortByMostRecentlyUpdated(notes) {
  return notes.toSorted((left, right) => {
    const dateOrder = right.updatedAt.localeCompare(left.updatedAt);
    return dateOrder === 0 ? right.id - left.id : dateOrder;
  });
}

function errorMessage(error) {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred. Please try again.";
}

export function useNotes(api = notesApi) {
  const notes = ref([]);
  const loading = ref(false);
  const loadError = ref("");
  const saving = ref(false);
  const deletingId = ref(null);

  async function loadNotes() {
    loading.value = true;
    loadError.value = "";

    try {
      notes.value = sortByMostRecentlyUpdated(await api.listNotes());
      return true;
    } catch (error) {
      loadError.value = errorMessage(error);
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function createNote(input) {
    saving.value = true;

    try {
      const note = await api.createNote(input);
      notes.value = sortByMostRecentlyUpdated([...notes.value, note]);
      return note;
    } finally {
      saving.value = false;
    }
  }

  async function updateNote(id, input) {
    saving.value = true;

    try {
      const updatedNote = await api.updateNote(id, input);
      notes.value = sortByMostRecentlyUpdated(
        notes.value.map((note) => (note.id === id ? updatedNote : note)),
      );
      return updatedNote;
    } finally {
      saving.value = false;
    }
  }

  async function deleteNote(id) {
    deletingId.value = id;

    try {
      await api.deleteNote(id);
      notes.value = notes.value.filter((note) => note.id !== id);
    } finally {
      deletingId.value = null;
    }
  }

  return {
    notes,
    loading,
    loadError,
    saving,
    deletingId,
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
  };
}

