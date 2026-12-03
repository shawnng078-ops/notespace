<script setup>
import { computed, nextTick, onMounted, ref } from "vue";

import AppHeader from "./components/AppHeader.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import EmptyState from "./components/EmptyState.vue";
import NoteCard from "./components/NoteCard.vue";
import NoteEditor from "./components/NoteEditor.vue";
import SearchInput from "./components/SearchInput.vue";
import ToastMessage from "./components/ToastMessage.vue";
import { useNotes } from "./composables/useNotes.js";
import { filterNotes } from "./utils/filterNotes.js";

const {
  notes,
  loading,
  loadError,
  saving,
  deletingId,
  loadNotes,
  createNote,
  updateNote,
  deleteNote,
} = useNotes();

const editorOpen = ref(false);
const editingNote = ref(null);
const editorError = ref("");
const deleteTarget = ref(null);
const deleteError = ref("");
const toastMessage = ref("");
const searchQuery = ref("");
let returnFocusTarget = null;

const filteredNotes = computed(() => filterNotes(notes.value, searchQuery.value));
const searchActive = computed(() => Boolean(searchQuery.value.trim()));
const noteCountLabel = computed(() => {
  const total = notes.value.length;

  if (searchActive.value) {
    return `${filteredNotes.value.length} of ${total} ${total === 1 ? "note" : "notes"}`;
  }

  return `${total} ${total === 1 ? "note" : "notes"}`;
});

function readableError(error) {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred. Please try again.";
}

function rememberFocus() {
  returnFocusTarget = document.activeElement;
}

async function restoreFocus() {
  await nextTick();
  const target = returnFocusTarget;
  returnFocusTarget = null;

  if (target?.isConnected) {
    target.focus();
    return;
  }

  document.querySelector("#collection-title")?.focus();
}

function showToast(message) {
  toastMessage.value = "";
  nextTick(() => {
    toastMessage.value = message;
  });
}

function openNewNote() {
  rememberFocus();
  editingNote.value = null;
  editorError.value = "";
  editorOpen.value = true;
}

function openEditor(note) {
  rememberFocus();
  editingNote.value = note;
  editorError.value = "";
  editorOpen.value = true;
}

function closeEditor() {
  editorOpen.value = false;
  editingNote.value = null;
  editorError.value = "";
  restoreFocus();
}

async function saveNote(input) {
  editorError.value = "";

  try {
    if (editingNote.value) {
      await updateNote(editingNote.value.id, input);
      closeEditor();
      showToast("Note updated.");
    } else {
      await createNote(input);
      searchQuery.value = "";
      closeEditor();
      showToast("Note created.");
    }
  } catch (error) {
    editorError.value = readableError(error);
  }
}

function requestDelete(note) {
  rememberFocus();
  deleteTarget.value = note;
  deleteError.value = "";
}

function cancelDelete() {
  deleteTarget.value = null;
  deleteError.value = "";
  restoreFocus();
}

async function confirmDelete() {
  const note = deleteTarget.value;

  if (!note) {
    return;
  }

  deleteError.value = "";

  try {
    await deleteNote(note.id);
    deleteTarget.value = null;
    restoreFocus();
    showToast("Note deleted.");
  } catch (error) {
    deleteError.value = readableError(error);
  }
}

onMounted(loadNotes);
</script>

<template>
  <div class="app-shell">
    <a
      class="skip-link"
      href="#main-content"
    >
      Skip to notes
    </a>
    <AppHeader @new-note="openNewNote" />

    <main
      id="main-content"
      class="main-content"
      tabindex="-1"
      :aria-busy="loading"
    >
      <section
        class="collection-header"
        aria-labelledby="collection-title"
      >
        <div>
          <p class="eyebrow">
            Your collection
          </p>
          <h1
            id="collection-title"
            tabindex="-1"
          >
            Notes
          </h1>
        </div>
        <div class="collection-meta">
          <span aria-live="polite">{{ noteCountLabel }}</span>
          <span aria-hidden="true">•</span>
          <span>Recently updated</span>
        </div>
      </section>

      <SearchInput
        v-if="!loading && !loadError && notes.length > 0"
        v-model="searchQuery"
      />

      <section
        v-if="loading"
        id="notes-collection"
        class="state-panel"
        role="status"
        aria-live="polite"
      >
        <span
          class="spinner"
          aria-hidden="true"
        />
        <h2>Gathering your notes</h2>
        <p>This should only take a moment.</p>
      </section>

      <section
        v-else-if="loadError"
        id="notes-collection"
        class="state-panel state-panel--error"
        role="alert"
      >
        <h2>We couldn’t load your notes</h2>
        <p>{{ loadError }}</p>
        <button
          class="button button--secondary"
          type="button"
          @click="loadNotes"
        >
          Try again
        </button>
      </section>

      <EmptyState
        v-else-if="notes.length === 0"
        id="notes-collection"
        @create="openNewNote"
      />

      <EmptyState
        v-else-if="filteredNotes.length === 0"
        id="notes-collection"
        :search-query="searchQuery"
        @clear="searchQuery = ''"
      />

      <ul
        v-else
        id="notes-collection"
        class="note-grid"
        aria-label="Notes"
      >
        <li
          v-for="note in filteredNotes"
          :key="note.id"
        >
          <NoteCard
            :note="note"
            @edit="openEditor"
            @delete="requestDelete"
          />
        </li>
      </ul>
    </main>

    <NoteEditor
      v-if="editorOpen"
      :note="editingNote"
      :saving="saving"
      :error="editorError"
      @save="saveNote"
      @cancel="closeEditor"
      @change="editorError = ''"
    />

    <ConfirmDialog
      v-if="deleteTarget"
      :note="deleteTarget"
      :pending="deletingId === deleteTarget.id"
      :error="deleteError"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />

    <ToastMessage
      v-if="toastMessage"
      :key="toastMessage"
      :message="toastMessage"
      @dismiss="toastMessage = ''"
    />
  </div>
</template>

