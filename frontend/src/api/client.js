const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const OFFLINE_MESSAGE =
  "ClearRead can't reach its server right now. Check your internet connection, then try again.";

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError(OFFLINE_MESSAGE, 0);
  }

  if (!response.ok) {
    let detail = `The request failed (error ${response.status}). Please try again.`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      /* Keep the generic message when the body is not JSON. */
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  health: () => request("/api/health"),
  simplify: (text, level) =>
    request("/api/simplify", {
      method: "POST",
      body: JSON.stringify({ text, level }),
    }),
  listDocuments: () => request("/api/documents"),
  getDocument: (id) => request(`/api/documents/${id}`),
  deleteDocument: (id) => request(`/api/documents/${id}`, { method: "DELETE" }),
};
