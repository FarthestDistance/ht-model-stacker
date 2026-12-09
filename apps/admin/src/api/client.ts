import type { ApiResponse } from '@model-stacker/data';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
const TOKEN_KEY = 'auth.token';

/** 本地读取登录凭证；已登录访问保密接口时携带 Authorization */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (res.status === 401 && path !== '/auth/login') {
    clearToken();
    if (window.location.pathname !== '/login') {
      const { pathname, search, hash } = window.location;
      window.location.replace(`/login?redirect=${encodeURIComponent(pathname + search + hash)}`);
    }
  }
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(typeof error?.message === 'string' ? error.message : `HTTP ${res.status}`);
  }
  const body = (await res.json()) as ApiResponse<T>;
  return body.data;
}
