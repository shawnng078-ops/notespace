<script setup>
import { computed } from "vue";

const props = defineProps({
  note: { type: Object, required: true },
});

defineEmits(["edit", "delete"]);

const formattedDate = computed(() => {
  const date = new Date(props.note.updatedAt);

  if (Number.isNaN(date.getTime())) {
    return "Recently updated";
  }

  return `Updated ${new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)}`;
});
</script>

<template>
  <article class="note-card">
    <div class="note-card__content">
      <h2 class="note-card__title">
        {{ note.title }}
      </h2>
      <p
        v-if="note.content"
        class="note-card__preview"
      >
        {{ note.content }}
      </p>
      <p
        v-else
        class="note-card__preview note-card__preview--empty"
      >
        No additional content
      </p>
    </div>

    <footer class="note-card__footer">
      <time :datetime="note.updatedAt">{{ formattedDate }}</time>
      <div class="note-card__actions">
        <button
          class="icon-button"
          type="button"
          :aria-label="`Edit ${note.title}`"
          title="Edit note"
          @click="$emit('edit', note)"
        >
          Edit
        </button>
        <button
          class="icon-button icon-button--danger"
          type="button"
          :aria-label="`Delete ${note.title}`"
          title="Delete note"
          @click="$emit('delete', note)"
        >
          Delete
        </button>
      </div>
    </footer>
  </article>
</template>

