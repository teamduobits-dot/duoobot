import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react'
import { adminLogin, type AdminRead } from '@/api/admin'

const TOKEN_KEY = 'admin_token'
const USER_KEY = 'admin_user'

interface AuthState {
  token: string | null
  admin: AdminRead | null
  isLoading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [admin, setAdmin] = useState<AdminRead | null>(() => {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? (JSON.parse(raw) as AdminRead) : null
    } catch {
      return null
    }
  })
  const [isLoading, setIsLoading] = useState(false)

  // Keep the client interceptor storage in sync with this context.
  useEffect(() => {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  }, [token])

  useEffect(() => {
    if (admin) localStorage.setItem(USER_KEY, JSON.stringify(admin))
    else localStorage.removeItem(USER_KEY)
  }, [admin])

  const login = async (username: string, password: string) => {
    setIsLoading(true)
    try {
      const res = await adminLogin({ username, password })
      setToken(res.access_token)
      setAdmin(res.admin)
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    setToken(null)
    setAdmin(null)
  }

  const value = useMemo(
    () => ({ token, admin, isLoading, login, logout }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token, admin, isLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
