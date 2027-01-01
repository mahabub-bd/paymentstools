/**
 * Normalized backend API base URL.
 * - In local dev (empty): uses relative `/api/...` proxied by Next.js rewrites to http://127.0.0.1:8080
 * - In production with separate Dokploy backend: set NEXT_PUBLIC_API_BASE_URL (or VITE_API_BASE_URL)=https://api.paybench.dev
 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}
