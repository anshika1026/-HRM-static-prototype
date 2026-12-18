export const API_BASE_URL = '/__mock_api__';

export const resolveAvatarUrl: (reference: string | null | undefined, userId?: string | null) => string | undefined = (reference) => {
  if (!reference || reference.startsWith('profile-photo:') || reference.startsWith('company-logo:')) return undefined;
  return reference;
};

export function resolveApiRequestPath(reference: string, apiBaseUrl = API_BASE_URL): string | null {
  try {
    const base = new URL(apiBaseUrl, typeof window === 'undefined' ? 'https://prototype.invalid' : window.location.origin);
    const parsed = new URL(reference, base.origin);
    if (parsed.origin !== base.origin) return null;
    const path = parsed.pathname.startsWith(base.pathname) ? parsed.pathname.slice(base.pathname.length) || '/' : parsed.pathname;
    return `${path}${parsed.search}`;
  } catch { return null; }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const normalized = path.replace(/^(?:\/api-backend)+(\/|$)/, '$1');
  return fetch(`${API_BASE_URL}${normalized}`, { ...init, credentials: 'omit' });
}
export async function refreshSession(): Promise<boolean> { return true; }
export function invalidateAuthRequests() {}
export async function clearAuthSession(): Promise<boolean> { return true; }
export function runAuthMutation<T>(operation: () => Promise<T>): Promise<T> { return operation(); }
