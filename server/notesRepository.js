const SELECT_NOTE_COLUMNS = `
  SELECT id, title, content, created_at, updated_at
  FROM notes
`;

function serializeDate(value) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new TypeError("Database returned an invalid note timestamp.");
  }

  return date.toISOString();
}

function mapNote(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    createdAt: serializeDate(row.created_at),
    updatedAt: serializeDate(row.updated_at),
  };
}

export function createNotesRepository(pool) {
  async function listNotes() {
    const [rows] = await pool.execute(
      `${SELECT_NOTE_COLUMNS} ORDER BY updated_at DESC, id DESC`,
    );

    return rows.map(mapNote);
  }

  async function getNoteById(id) {
    const [rows] = await pool.execute(
      `${SELECT_NOTE_COLUMNS} WHERE id = ? LIMIT 1`,
      [id],
    );

    return rows.length === 0 ? null : mapNote(rows[0]);
  }

  async function createNote({ title, content }) {
    const timestamp = new Date();
    const [result] = await pool.execute(
      `
        INSERT INTO notes (title, content, created_at, updated_at)
        VALUES (?, ?, ?, ?)
      `,
      [title, content, timestamp, timestamp],
    );

    return getNoteById(result.insertId);
  }

  async function updateNote(id, { title, content }) {
    const existingNote = await getNoteById(id);

    if (!existingNote) {
      return null;
    }

    await pool.execute(
      `
        UPDATE notes
        SET title = ?, content = ?, updated_at = ?
        WHERE id = ?
      `,
      [title, content, new Date(), id],
    );

    return getNoteById(id);
  }

  async function deleteNote(id) {
    const [result] = await pool.execute("DELETE FROM notes WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }

  return {
    listNotes,
    getNoteById,
    createNote,
    updateNote,
    deleteNote,
  };
}

