<script setup>
import { onBeforeUnmount, onMounted } from "vue";

defineProps({ message: { type: String, required: true } });
const emit = defineEmits(["dismiss"]);
let dismissTimer;

onMounted(() => {
  dismissTimer = window.setTimeout(() => emit("dismiss"), 4_000);
});

onBeforeUnmount(() => window.clearTimeout(dismissTimer));
</script>

<template>
  <div
    class="toast"
    role="status"
    aria-live="polite"
  >
    <span
      class="toast__check"
      aria-hidden="true"
    >✓</span>
    <span>{{ message }}</span>
    <button
      class="toast__close"
      type="button"
      aria-label="Dismiss notification"
      @click="$emit('dismiss')"
    >
      ×
    </button>
  </div>
</template>

