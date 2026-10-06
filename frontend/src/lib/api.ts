//thin fetch wrapper for the NestJS backend. everything goes thru caddy on the
//same origin (/api/* -> backend:3000) so the httpOnly access_token cookie is
//sent automatically, credentials: 'include' just makes that explicit
const API_BASE = '/api';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

//nest error bodies look like { message: string | string[], statusCode, error },
//ValidationPipe sends an array of messages so join those into one line
const extractMessage = (body: unknown, fallback: string): string => {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as { message: unknown };
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
  }
  return fallback;
};

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  //unfollow/unreblog return void -> empty body, res.json() would throw on it
  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    throw new ApiError(res.status, extractMessage(data, res.statusText));
  }
  return data as T;
};

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
