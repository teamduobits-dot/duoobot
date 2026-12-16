import axios from 'axios'
import { API_BASE_URL, API_TIMEOUT } from '@/config/env'

// Single configured axios instance used across the app.
// baseURL empty => requests hit the current origin and are proxied to the
// FastAPI backend (dev) or served by Cloudflare Pages (prod with rewrite).
export const api = axios.create({
  baseURL: API_BASE_URL || '/api/v1',
  timeout: API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' }
})

// Attach the admin JWT (when present) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Normalise errors into a clean message. Never expose backend internals to users.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Something went wrong. Please try again.'
    return Promise.reject(new Error(message))
  }
)
