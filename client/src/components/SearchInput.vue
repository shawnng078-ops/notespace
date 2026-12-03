<script setup>
import { nextTick, ref } from "vue";

defineProps({
  modelValue: { type: String, required: true },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);
const input = ref(null);

function update(event) {
  emit("update:modelValue", event.target.value);
}

async function clear() {
  emit("update:modelValue", "");
  await nextTick();
  input.value?.focus();
}
</script>

<template>
  <form
    class="search-form"
    role="search"
    @submit.prevent
  >
    <label
      class="sr-only"
      for="note-search"
    >
      Search notes
    </label>
    <div class="search-control">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
      >
        <path
          d="m21 21-4.35-4.35m2.35-5.15a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
      <input
        id="note-search"
        ref="input"
        :value="modelValue"
        type="search"
        maxlength="200"
        placeholder="Search titles and content"
        aria-controls="notes-collection"
        :disabled="disabled"
        @input="update"
        @keydown.esc.prevent="clear"
      >
      <button
        v-if="modelValue"
        class="search-clear"
        type="button"
        aria-label="Clear search"
        @click="clear"
      >
        Clear
      </button>
    </div>
  </form>
</template>

