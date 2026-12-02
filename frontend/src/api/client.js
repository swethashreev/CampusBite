const TOKEN_KEY = 'campusbite_token';
const SERVER_URL_KEY = 'campusbite_server_url';
const DEFAULT_CAPACITOR_API_URL = 'http://10.0.2.2:8000';

export function isNativeCapacitor() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
  );
}

export function getApiBaseUrl() {
  const custom = localStorage.getItem(SERVER_URL_KEY);
  if (custom && custom.trim()) {
    return custom.trim().replace(/\/+$/, '');
  }
  if (isNativeCapacitor()) {
    return DEFAULT_CAPACITOR_API_URL;
  }
  return '';
}

export function setApiBaseUrl(url) {
  if (!url || !url.trim()) {
    localStorage.removeItem(SERVER_URL_KEY);
    return;
  }
  localStorage.setItem(SERVER_URL_KEY, url.trim().replace(/\/+$/, ''));
}

export function resolveApiUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBaseUrl();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  return resolveApiUrl(path);
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(resolveApiUrl(path), {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      isNativeCapacitor()
        ? `Cannot reach CampusBite server (${getApiBaseUrl()}). Check Server Settings or ensure backend is running.`
        : 'Unable to reach CampusBite server. Please check your connection.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data !== null && (data.detail || data.message)) ||
      (typeof data === 'string' && data) ||
      `Request failed (${response.status})`;
    const err = new Error(Array.isArray(message) ? message.map((m) => m.msg).join(', ') : message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export function formatCurrency(amount) {
  return `₹${Number(amount || 0).toFixed(2).replace(/\.00$/, '')}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  const normalized = isoString.endsWith('Z') ? isoString : `${isoString}Z`;
  const d = new Date(normalized);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
