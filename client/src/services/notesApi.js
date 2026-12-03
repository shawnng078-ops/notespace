export class ApiError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR" } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function createNotesApi(fetchImplementation = globalThis.fetch) {
  async function request(path, { method = "GET", body } = {}) {
    const options = {
      method,
      headers: {
        accept: "application/json",
      },
    };

    if (body !== undefined) {
      options.headers["content-type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    let response;

    try {
      response = await fetchImplementation(path, options);
    } catch (error) {
      throw new ApiError(
        "Unable to reach Notespace. Check your connection and try again.",
        { code: "NETWORK_ERROR" },
        { cause: error },
      );
    }

    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.includes("application/json")) {
      throw new ApiError("The server returned an unexpected response.", {
        status: response.status,
        code: "INVALID_RESPONSE",
      });
    }

    let data;

    try {
      data = await response.json();
    } catch {
      throw new ApiError("The server returned invalid JSON.", {
        status: response.status,
        code: "INVALID_RESPONSE",
      });
    }

    if (!response.ok) {
      throw new ApiError(
        data?.error?.message ?? "The request could not be completed.",
        {
          status: response.status,
          code: data?.error?.code ?? "REQUEST_FAILED",
        },
      );
    }

    return data;
  }

  return {
    async listNotes() {
      const data = await request("/api/notes");
      return data.notes;
    },

    async createNote(input) {
      const data = await request("/api/notes", {
        method: "POST",
        body: input,
      });
      return data.note;
    },

    async updateNote(id, input) {
      const data = await request(`/api/notes/${id}`, {
        method: "PUT",
        body: input,
      });
      return data.note;
    },

    async deleteNote(id) {
      await request(`/api/notes/${id}`, { method: "DELETE" });
    },
  };
}

export const notesApi = createNotesApi();

