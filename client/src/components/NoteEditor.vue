<script setup>
import { computed, nextTick, onMounted, ref } from "vue";

const props = defineProps({
  note: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  error: { type: String, default: "" },
});

const emit = defineEmits(["cancel", "save", "change"]);
const dialog = ref(null);
const titleInput = ref(null);
const title = ref(props.note?.title ?? "");
const content = ref(props.note?.content ?? "");
const clientError = ref("");
const originalTitle = title.value;
const originalContent = content.value;

const isEditing = computed(() => Boolean(props.note));
const isDirty = computed(
  () => title.value !== originalTitle || content.value !== originalContent,
);
const errorMessage = computed(() => clientError.value || props.error);

onMounted(async () => {
  dialog.value.showModal();
  await nextTick();
  titleInput.value?.focus();
});

function notifyChange() {
  clientError.value = "";
  emit("change");
}

function requestClose(event) {
  event?.preventDefault();

  if (props.saving) {
    return;
  }

  if (isDirty.value && !window.confirm("Discard your unsaved changes?")) {
    return;
  }

  emit("cancel");
}

function handleBackdrop(event) {
  if (event.target === event.currentTarget) {
    requestClose(event);
  }
}

function submit() {
  clientError.value = "";
  const trimmedTitle = title.value.trim();

  if (!trimmedTitle) {
    clientError.value = "Enter a title before saving.";
    titleInput.value?.focus();
    return;
  }

  emit("save", { title: trimmedTitle, content: content.value });
}
</script>

<template>
  <dialog
    ref="dialog"
    class="modal modal--editor"
    aria-labelledby="editor-title"
    @cancel="requestClose"
    @click="handleBackdrop"
  >
    <div class="modal__panel editor-panel">
      <header class="editor-header">
        <div>
          <p class="eyebrow">
            {{ isEditing ? "Editing note" : "New note" }}
          </p>
          <h2 id="editor-title">
            {{ isEditing ? "Refine your note" : "Capture something worth keeping" }}
          </h2>
        </div>
        <button
          class="modal__close"
          type="button"
          aria-label="Close note editor"
          :disabled="saving"
          @click="requestClose"
        >
          ×
        </button>
      </header>

      <form
        novalidate
        @submit.prevent="submit"
      >
        <div class="field">
          <div class="field__label-row">
            <label for="note-title">Title</label>
            <span>{{ title.length }}/120</span>
          </div>
          <input
            id="note-title"
            ref="titleInput"
            v-model="title"
            name="title"
            type="text"
            maxlength="120"
            autocomplete="off"
            required
            :aria-invalid="Boolean(errorMessage)"
            :aria-describedby="errorMessage ? 'editor-error' : null"
            @input="notifyChange"
          >
        </div>

        <div class="field field--content">
          <div class="field__label-row">
            <label for="note-content">Content</label>
            <span>{{ content.length.toLocaleString() }}/20,000</span>
          </div>
          <textarea
            id="note-content"
            v-model="content"
            name="content"
            maxlength="20000"
            placeholder="Write freely…"
            :aria-describedby="errorMessage ? 'editor-error' : null"
            @input="notifyChange"
          />
        </div>

        <p
          v-if="errorMessage"
          id="editor-error"
          class="form-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>

        <footer class="editor-footer">
          <p>Notes are saved as plain text.</p>
          <div class="modal__actions">
            <button
              class="button button--secondary"
              type="button"
              :disabled="saving"
              @click="requestClose"
            >
              Cancel
            </button>
            <button
              class="button button--primary"
              type="submit"
              :disabled="saving"
            >
              {{ saving ? "Saving…" : isEditing ? "Save changes" : "Create note" }}
            </button>
          </div>
        </footer>
      </form>
    </div>
  </dialog>
</template>

