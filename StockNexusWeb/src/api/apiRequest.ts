interface ProblemDetails {
  detail?: string;
  title?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages[0]);
    this.name = "ApiError";
    this.status = status;
    this.messages = messages;
  }
}

const errorMessages: Record<number, string> = {
  401: "Your session has expired. Sign in again to continue.",
  403: "You do not have permission to perform this action.",
  404: "The requested record could not be found.",
  429: "Too many requests. Wait a moment and try again.",
};

export async function apiRequest<T>(
  endpoint: string,
  token?: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json, application/problem+json");
  if (token) headers.set("Authorization", "Bearer " + token);
  if (options.body) headers.set("Content-Type", "application/json");

  const response = await fetch("/api" + endpoint, { ...options, headers });
  const isJson = response.headers.get("content-type")?.includes("json");
  if (!response.ok) {
    const problem: ProblemDetails | null = isJson && response.status < 500
      ? await response.json().catch(() => null)
      : null;
    const fieldErrors = Object.values(problem?.errors ?? {}).flat();
    const fallback = errorMessages[response.status] || "The server could not complete the request.";
    throw new ApiError(response.status, fieldErrors.length
      ? [...new Set(fieldErrors)]
      : [problem?.detail || errorMessages[response.status] || problem?.title || fallback]);
  }

  if (response.status === 204) return undefined as T;
  if (!isJson) throw new Error("The API returned an unexpected response.");
  return response.json();
}

export function messagesFor(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  if (error instanceof TypeError) return ["Unable to reach StockNexus. Check your connection and try again."];
  return [error instanceof Error ? error.message : "Something went wrong. Try again."];
}
