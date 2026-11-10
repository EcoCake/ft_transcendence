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

//set by AuthProvider. called when a request gets a 401 in the middle of a session, which means
//the login cookie/jwt ran out (or got invalid) -> log out locally and show "session expired"
let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (handler: (() => void) | null) => {
  onSessionExpired = handler;
};

//routes where a 401 means something else, NOT an expired session:
//wrong password / bad 2fa code, not logged in yet (the startup /auth/me check), already logging out
const isAuthEntryRoute = (method: string, path: string) =>
  path === '/auth/login' ||
  path === '/auth/2fa/login' ||
  path === '/auth/register' ||
  path === '/auth/logout' ||
  (method === 'GET' && path === '/auth/me');

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  //files go as FormData (multipart), everything else as json
  const isForm = body instanceof FormData;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    //no Content-Type for FormData: the browser writes it itself, including the boundary that separates the parts
    headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body), //body empty if yes undef, else is it file(isform), yes send as is else send json
  });


  //unfollow/unreblog return void -> empty body, res.json() would throw on it
  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    if (res.status === 401 && !isAuthEntryRoute(method, path)) onSessionExpired?.();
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
