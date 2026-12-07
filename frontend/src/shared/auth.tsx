import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { api, tokenStore } from './api'
import type { AuthResponse, Role, User } from './types'

interface AuthCtx {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (data: RegisterData) => Promise<User>
  logout: () => void
  setUser: (u: User) => void
}
export interface RegisterData { email: string; password: string; firstName: string; lastName: string; phone?: string; role: 'PATIENT' | 'DOCTOR' }

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx)
export const useAuth = () => useContext(Ctx)

export const homeFor = (role: Role) => (role === 'PATIENT' ? '/patient' : role === 'DOCTOR' ? '/doctor' : '/admin')

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!tokenStore.get())
  const qc = useQueryClient()

  useEffect(() => {
    if (!tokenStore.get()) return
    api.get<User>('/auth/me').then((r) => setUser(r.data)).catch(() => tokenStore.clear()).finally(() => setLoading(false))
  }, [])

  const accept = (r: AuthResponse) => { tokenStore.set(r.token); setUser(r.user); return r.user }

  const login = useCallback(async (email: string, password: string) =>
    accept((await api.post<AuthResponse>('/auth/login', { email, password })).data), [])
  const register = useCallback(async (d: RegisterData) =>
    accept((await api.post<AuthResponse>('/auth/register', d)).data), [])
  const logout = useCallback(() => { tokenStore.clear(); setUser(null); qc.clear() }, [qc])

  return <Ctx.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</Ctx.Provider>
}

/** Route guard: must be signed in, and have one of the allowed roles. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="p-10 text-muted">Chargement…</div>
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />
  return <>{children}</>
}
