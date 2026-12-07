import axios, { AxiosError } from 'axios'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'

// Trade-off (documented in the report): the JWT lives in localStorage for simplicity.
// Production would use an in-memory access token + httpOnly refresh cookie.
const TOKEN_KEY = 'medical.token'
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use((config) => {
  const t = tokenStore.get()
  if (t) config.headers.Authorization = `Bearer ${t}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const url = error.config?.url ?? ''
    if (error.response?.status === 401 && !url.includes('/auth/login')) {
      tokenStore.clear()
      if (!location.pathname.startsWith('/login')) location.assign('/login')
    }
    return Promise.reject(error)
  },
)

/** Human-readable message from a Spring error body {status, message}. */
export function errorMessage(e: unknown): string {
  const err = e as AxiosError<{ message?: string }>
  if (err.response?.data?.message) return err.response.data.message
  if (err.code === 'ERR_NETWORK') return 'Serveur injoignable. Vérifiez que la passerelle (port 8080) est démarrée.'
  return 'Une erreur est survenue. Réessayez.'
}

export const httpStatus = (e: unknown) => (e as AxiosError).response?.status
