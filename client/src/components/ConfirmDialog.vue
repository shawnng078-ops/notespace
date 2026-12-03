<script setup>
import { nextTick, onMounted, ref } from "vue";

defineProps({
  note: { type: Object, required: true },
  pending: { type: Boolean, default: false },
  error: { type: String, default: "" },
});

const emit = defineEmits(["cancel", "confirm"]);
const dialog = ref(null);
const cancelButton = ref(null);

onMounted(async () => {
  dialog.value.showModal();
  await nextTick();
  cancelButton.value?.focus();
});

function handleCancel(event) {
  event.preventDefault();

  if (!event.currentTarget.hasAttribute("data-pending")) {
    emit("cancel");
  }
}

function handleBackdrop(event) {
  if (
    event.target === event.currentTarget &&
    !event.currentTarget.hasAttribute("data-pending")
  ) {
    emit("cancel");
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="modal modal--confirm"
    aria-labelledby="delete-title"
    aria-describedby="delete-description"
    :data-pending="pending ? '' : null"
    @cancel="handleCancel"
    @click="handleBackdrop"
  >
    <div class="modal__panel">
      <div
        class="danger-mark"
        aria-hidden="true"
      >
        !
      </div>
      <h2 id="delete-title">
        Delete “{{ note.title }}”?
      </h2>
      <p id="delete-description">
        This note will be permanently removed. This cannot be undone.
      </p>

      <p
        v-if="error"
        class="form-error"
        role="alert"
      >
        {{ error }}
      </p>

      <div class="modal__actions">
        <button
          ref="cancelButton"
          class="button button--secondary"
          type="button"
          :disabled="pending"
          @click="$emit('cancel')"
        >
          Cancel
        </button>
        <button
          class="button button--danger"
          type="button"
          :disabled="pending"
          @click="$emit('confirm')"
        >
          {{ pending ? "Deleting…" : "Delete note" }}
        </button>
      </div>
    </div>
  </dialog>
</template>

