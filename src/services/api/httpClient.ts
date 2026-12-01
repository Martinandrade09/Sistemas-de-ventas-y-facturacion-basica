/**
 * Cliente HTTP centralizado para comunicación con la API REST PHP.
 * - Utiliza VITE_API_BASE_URL con fallback al servidor XAMPP local.
 * - Envía cookies HttpOnly de sesión mediante credentials: 'include'.
 * - Mantiene el token CSRF exclusivamente en memoria (nunca en localStorage).
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: unknown;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const DEFAULT_API_BASE_URL = 'http://localhost:3008/sistema-ventas/api';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

// Estado en memoria del token CSRF (no persistido en navegador)
let csrfTokenInMemory: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const setCsrfToken = (token: string | null): void => {
  csrfTokenInMemory = token;
};

export const getCsrfToken = (): string | null => csrfTokenInMemory;

export const clearCsrfToken = (): void => {
  csrfTokenInMemory = null;
};

export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  unauthorizedHandler = handler;
};

export interface RequestOptions extends Omit<RequestInit, 'body' | 'method'> {
  body?: unknown;
  skipUnauthorizedHandler?: boolean;
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { body, headers: customHeaders, skipUnauthorizedHandler, ...rest } = options;

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const headers = new Headers(customHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  const isMutative = method !== 'GET';
  if (isMutative && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (isMutative && csrfTokenInMemory) {
    headers.set('X-CSRF-Token', csrfTokenInMemory);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'include',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...rest,
    });
  } catch {
    throw new ApiError(
      'No fue posible conectar con el servidor. Verifica que Apache/XAMPP esté activo.',
      0
    );
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (response.status === 401 && !skipUnauthorizedHandler && unauthorizedHandler) {
    clearCsrfToken();
    unauthorizedHandler();
  }

  if (!response.ok || !payload?.success) {
    const message =
      payload?.message ||
      `Error HTTP ${response.status} al comunicarse con el servidor.`;
    throw new ApiError(message, response.status, payload?.error);
  }

  return payload;
}

export const httpClient = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>('GET', endpoint, options),
  post: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', endpoint, { ...options, body }),
  put: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PUT', endpoint, { ...options, body }),
  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>('DELETE', endpoint, options),
};
