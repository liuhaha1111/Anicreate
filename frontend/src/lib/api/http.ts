export interface HttpClient {
  request<T>(path: string, init?: HttpRequestInit): Promise<T>;
}

export interface HttpRequestInit extends Omit<RequestInit, 'body'> {
  body?: BodyInit | Record<string, unknown>;
}

export interface CreateHttpClientOptions {
  baseUrl?: string;
  fetchFn?: typeof fetch;
  getAccessToken?: () => Promise<string | null>;
}

function getApiBaseUrl() {
  const configured = (import.meta.env as Record<string, string | undefined>).VITE_BACKEND_URL;
  if (configured && configured.trim()) {
    return configured.trim();
  }

  return window.location.origin;
}

function normalizeUrl(baseUrl: string, path: string) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return new URL(path.replace(/^\//, ''), `${baseUrl.replace(/\/$/, '')}/`).toString();
}

function isJsonObjectBody(body: HttpRequestInit['body']): body is Record<string, unknown> {
  return Boolean(body) && typeof body === 'object' && !(body instanceof FormData) && !(body instanceof Blob) && !(body instanceof URLSearchParams);
}

async function readErrorMessage(response: Response) {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const payload = (await response.json()) as {error?: string; message?: string};
    return payload.error ?? payload.message ?? `Request failed with status ${response.status}`;
  }

  const text = await response.text();
  return text.trim() || `Request failed with status ${response.status}`;
}

export function createHttpClient(options: CreateHttpClientOptions = {}): HttpClient {
  const baseUrl = options.baseUrl ?? getApiBaseUrl();
  const fetchFn = options.fetchFn ?? fetch;

  return {
    async request<T>(path: string, init: HttpRequestInit = {}) {
      const headers = new Headers(init.headers);
      const token = await options.getAccessToken?.();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      let body = init.body;
      if (isJsonObjectBody(body)) {
        headers.set('Content-Type', 'application/json');
        body = JSON.stringify(body);
      }

      const response = await fetchFn(normalizeUrl(baseUrl, path), {
        ...init,
        headers,
        body,
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return (await response.json()) as T;
    },
  };
}
