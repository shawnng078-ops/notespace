<script setup>
import { computed } from "vue";

const props = defineProps({
  searchQuery: { type: String, default: "" },
});

defineEmits(["create", "clear"]);

const hasSearch = computed(() => Boolean(props.searchQuery.trim()));
</script>

<template>
  <section
    class="empty-state"
    aria-labelledby="empty-title"
  >
    <div
      class="empty-state__mark"
      aria-hidden="true"
    >
      <span /><span /><span />
    </div>
    <h2 id="empty-title">
      {{ hasSearch ? `No notes match “${searchQuery.trim()}”` : "A quiet place for your thoughts" }}
    </h2>
    <p v-if="hasSearch">
      Try another phrase or clear the search to see every note.
    </p>
    <p v-else>
      Your notes will appear here. Start with an idea, a reminder, or anything
      worth keeping.
    </p>
    <button
      v-if="hasSearch"
      class="button button--secondary"
      type="button"
      @click="$emit('clear')"
    >
      Clear search
    </button>
    <button
      v-else
      class="button button--primary"
      type="button"
      @click="$emit('create')"
    >
      Create your first note
    </button>
  </section>
</template>

