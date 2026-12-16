// Frontend environment configuration.
// Only VITE_* variables are exposed to the browser. Never put secrets here.

// Base URL of the backend API. Leave empty to use the same origin
// (Vite dev proxy in development, or a Pages rewrite/function in production).
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''

// Convenience flag for dev-only behaviour.
export const IS_DEV: boolean = import.meta.env.DEV

// Default request timeout (ms).
export const API_TIMEOUT = 15000
