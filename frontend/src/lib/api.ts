export const API_BASE = (
  ((import.meta as any).env?.VITE_API_URL as string | undefined) || '/api'
).replace(/\/+$/, '');

export function getApiOrigin(): string {
  if (/^https?:\/\//i.test(API_BASE)) {
    try {
      return new URL(API_BASE).origin;
    } catch {
      return '';
    }
  }
  return '';
}

export function getAuthToken(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem('devnix_token') || window.localStorage.getItem('token') || '';
}

export function saveAuthSession({
  token,
  user,
  permissions,
}: {
  token?: string;
  user?: any;
  permissions?: any;
}) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem('devnix_token', token);
  if (user) window.localStorage.setItem('devnix_user', JSON.stringify(user));
  if (permissions !== undefined) {
    window.localStorage.setItem('devnix_permissions', JSON.stringify(permissions));
  }
}

export function getAuthUser() {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.localStorage.getItem('devnix_user') || 'null');
  } catch {
    return null;
  }
}

export function getStoredPermissions() {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.localStorage.getItem('devnix_permissions') || 'null');
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('devnix_token');
  window.localStorage.removeItem('devnix_user');
  window.localStorage.removeItem('devnix_permissions');
  window.localStorage.removeItem('token');
  window.sessionStorage.removeItem('devnix_reviews_vault_unlocked');
}

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || payload.error || `API request failed (${response.status})`);
  }
  return payload;
}

export async function publicGet(endpoint: string) {
  const response = await fetch(`${API_BASE}${endpoint}`, { cache: 'no-store' });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Request failed (${response.status})`);
  }
  return payload;
}

export async function uploadMediaFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const result = await apiRequest('/media/upload', {
    method: 'POST',
    body: formData,
  });
  return result.url;
}

export function assetUrl(path?: string): string {
  if (!path) return '';
  if (path.startsWith('/api/')) {
    const origin = getApiOrigin();
    return origin ? `${origin}${path}` : path;
  }
  if (/^(https?:|data:|blob:|\/)/i.test(path)) return path;
  return `/${String(path).replace(/^\//, '')}`;
}
