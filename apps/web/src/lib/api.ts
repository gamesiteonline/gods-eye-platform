let csrfToken: string | undefined;

export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function getCsrfToken(force = false): Promise<string> {
  if (csrfToken && !force) return csrfToken;
  const response = await fetch("/api/v1/auth/csrf", {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new ApiRequestError("Security token could not be initialized. Try again.", response.status);
  const payload = (await response.json()) as { token?: string };
  if (!payload.token) throw new ApiRequestError("Security token response was invalid.", response.status);
  csrfToken = payload.token;
  return payload.token;
}

async function buildResponse(path: string, init: RequestInit, token?: string): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("X-Gods-Eye-CSRF", token);
  return fetch(path, { ...init, headers, credentials: "include" });
}

async function responseMessage(response: Response): Promise<string> {
  const body = (await response.clone().json().catch(() => ({}))) as { message?: string | string[] };
  if (Array.isArray(body.message)) return body.message[0] ?? `Request failed (${response.status}).`;
  if (typeof body.message === "string" && body.message.length < 300) return body.message;
  return `Request failed (${response.status}).`;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const isUnsafe = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  let token = isUnsafe ? await getCsrfToken() : undefined;
  let response = await buildResponse(path, init, token);

  if (isUnsafe && response.status === 403) {
    const errorText = await responseMessage(response);
    if (errorText.toLowerCase().includes("csrf")) {
      token = await getCsrfToken(true);
      response = await buildResponse(path, init, token);
    }
  }

  if (!response.ok) throw new ApiRequestError(await responseMessage(response), response.status);
  if (response.status === 204) return undefined as T;
  const contentLength = response.headers.get("content-length");
  if (contentLength === "0") return undefined as T;
  return (await response.json()) as T;
}
