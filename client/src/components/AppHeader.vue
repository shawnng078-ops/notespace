<script setup>
defineEmits(["new-note"]);
</script>

<template>
  <header class="app-header">
    <a
      class="brand"
      href="#main-content"
    >
      <span
        class="brand__mark"
        aria-hidden="true"
      >N</span>
      <span>
        <span class="brand__name">Notespace</span>
        <span class="brand__tagline">Everything worth keeping.</span>
      </span>
    </a>

    <button
      class="button button--primary"
      type="button"
      @click="$emit('new-note')"
    >
      <span aria-hidden="true">+</span>
      New note
    </button>
  </header>
</template>

