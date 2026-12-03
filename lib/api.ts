export type Language = "mini" | "c" | "cpp" | "java" | "python" | "javascript" | "typescript";
export type Diagnostic = { severity?: string; message: string; line?: number; column?: number; source?: string };
export type CompileResult = { ok: boolean; language: string; source: string; output: string; diagnostics: Diagnostic[]; ast?: unknown };
export type Project = { id: string; name: string; description: string | null; createdAt: string; updatedAt: string };
export type CodeFile = { id: string; projectId: string; name: string; language: string; sourceCode: string; createdAt: string; updatedAt: string };
export type User = { id: string; name: string; email: string };
export type ApiEnvelope<T> = { success: boolean; data: T; message?: string };

export class ApiClientError extends Error {
  constructor(message: string, public status: number) { super(message); this.name = "ApiClientError"; }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/backend-api${path}`, {
      ...init,
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiClientError("Could not reach the backend. Make sure the backend server is running.", 0);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null) as ApiEnvelope<T> | { message?: string } | null;
  if (typeof payload !== "object" || payload === null || !("data" in payload)) {
    const message = payload && "message" in payload && payload.message ? payload.message : `Request failed (${response.status})`;
    throw new ApiClientError(message, response.status);
  }
  return payload.data;
}

export const json = (method: string, value?: unknown): RequestInit => ({ method, ...(value === undefined ? {} : { body: JSON.stringify(value) }) });


