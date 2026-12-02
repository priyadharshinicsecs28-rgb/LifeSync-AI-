const rawBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const API_BASE = rawBase === '/api' || rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

export function getToken() {
  return localStorage.getItem('lifesync_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('lifesync_token', token);
  else localStorage.removeItem('lifesync_token');
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
