export function filterNotes(notes, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  if (!normalizedQuery) {
    return notes;
  }

  return notes.filter((note) => {
    const searchableText = `${note.title}\n${note.content}`.toLocaleLowerCase();
    return searchableText.includes(normalizedQuery);
  });
}

