export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  simulated: boolean;
}

const baseUrl = process.env.NEXT_PUBLIC_WAGEET_API_URL;

/**
 * Typed fetch wrapper for the Wageet admin API.
 * When NEXT_PUBLIC_WAGEET_API_URL is unset, callers must use the local preview store.
 * This client never fabricates a successful remote response.
 */
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<ApiSuccess<T>> {
  if (!baseUrl) {
    throw new ApiError("Wageet API is not configured. This portal is showing a local preview.", 0);
  }
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new ApiError(`Wageet API returned ${response.status}`, response.status);
  }
  const data = (await response.json()) as T;
  return { ok: true, data, simulated: false };
}

export function isApiConfigured() {
  return Boolean(baseUrl);
}
