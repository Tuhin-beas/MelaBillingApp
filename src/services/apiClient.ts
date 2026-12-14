import { API_BASE_URLS } from '../config/api';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  accessToken?: string;
  timeoutMs?: number;
  networkErrorMessage?: string;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    accessToken,
    timeoutMs = 5000,
    networkErrorMessage = 'Unable to connect to server. Please verify the backend is running.',
  } = options;

  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response: Response | null = null;

  for (const baseUrl of API_BASE_URLS) {
    try {
      const requestBody =
        body === undefined
          ? undefined
          : isFormData
          ? (body as FormData)
          : JSON.stringify(body);

      response = await fetchWithTimeout(
        `${baseUrl}${path}`,
        {
          method,
          headers,
          ...(requestBody !== undefined ? { body: requestBody } : {}),
        },
        timeoutMs,
      );
      break;
    } catch {
      // Try next candidate base URL
    }
  }

  if (!response) {
    throw new Error(networkErrorMessage);
  }

  let parsed: ApiResponse<T> | null = null;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    parsed = null;
  }

  if (!response.ok || !parsed?.success || parsed.data === undefined) {
    throw new Error(
      parsed?.error?.message ||
        parsed?.message ||
        `Request failed with status ${response.status}.`,
    );
  }

  return parsed.data;
}
