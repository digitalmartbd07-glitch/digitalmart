export type ApiResult<T> = { ok: true } & T;

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }

  let body: (T & { ok?: boolean; error?: string }) | null = null;
  try {
    body = (await response.json()) as T & { ok?: boolean; error?: string };
  } catch {
    body = null;
  }

  if (!response.ok || !body?.ok) {
    throw new Error(body?.error ?? "Something went wrong. Please try again.");
  }
  return body as ApiResult<T>;
}
