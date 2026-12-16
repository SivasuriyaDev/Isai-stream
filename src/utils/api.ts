const STORAGE_KEY = 'isaistream_api_base_url';

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function getStoredApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return normalizeBaseUrl(window.localStorage.getItem(STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

export function setStoredApiBaseUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeBaseUrl(url);
    if (normalized) {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getApiBaseUrl(): string {
  const stored = getStoredApiBaseUrl();
  if (stored) return stored;
  const envBase = import.meta.env.VITE_API_BASE_URL;
  return typeof envBase === 'string' ? normalizeBaseUrl(envBase) : '';
}

export function apiUrl(path: string): string {
  const base = getApiBaseUrl();
  if (!base) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
