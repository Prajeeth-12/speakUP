// Single source of truth for backend REST and WebSocket base URLs.
// Empty string ("") uses same-origin relative URLs (CloudFront -> ALB in prod, Vite proxy in dev).
// Explicit VITE_API_BASE_URL / VITE_API_WS_URL can still override for split-domain deployments.

const rawApiBase = ((import.meta as any).env?.VITE_API_BASE_URL ?? '').trim();
export const API_BASE_URL = rawApiBase.replace(/\/+$/, '');

const rawWsBase = ((import.meta as any).env?.VITE_API_WS_URL ?? '').trim();
export const WS_BASE_URL = (
  rawWsBase ||
  (API_BASE_URL
    ? API_BASE_URL.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://')
    : typeof window !== 'undefined'
    ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
    : '')
).replace(/\/+$/, '');
