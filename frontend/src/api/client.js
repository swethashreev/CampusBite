const TOKEN_KEY = 'campusbite_token';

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

  const response = await fetch(path, {
    ...options,
    headers,
  });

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
