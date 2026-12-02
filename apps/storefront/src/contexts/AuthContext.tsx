import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { clearStoredJwtToken, getStoredJwtToken, medusa } from "../lib/medusa"

export interface AuthCustomer {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
}

interface AuthContextValue {
  customer: AuthCustomer | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthCustomer>
  register: (input: {
    email: string
    password: string
    first_name: string
    last_name: string
  }) => Promise<AuthCustomer>
  logout: () => Promise<void>
  refreshCustomer: () => Promise<AuthCustomer | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message
  }
  return fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<AuthCustomer | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshCustomer = useCallback(async (): Promise<AuthCustomer | null> => {
    const token = getStoredJwtToken()
    if (!token) {
      setCustomer(null)
      return null
    }
    try {
      const { customer: current } = await medusa.store.customer.retrieve()
      const normalized: AuthCustomer = {
        id: current.id,
        email: current.email,
        first_name: current.first_name,
        last_name: current.last_name,
      }
      setCustomer(normalized)
      return normalized
    } catch {
      clearStoredJwtToken()
      setCustomer(null)
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await refreshCustomer()
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [refreshCustomer])

  const login = useCallback(async (email: string, password: string): Promise<AuthCustomer> => {
    const normalizedEmail = email.trim().toLowerCase()
    try {
      await medusa.auth.login("customer", "emailpass", {
        email: normalizedEmail,
        password,
      })
      const { customer: current } = await medusa.store.customer.retrieve()
      const normalized: AuthCustomer = {
        id: current.id,
        email: current.email,
        first_name: current.first_name,
        last_name: current.last_name,
      }
      setCustomer(normalized)
      return normalized
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Login failed, please check your email and password"))
    }
  }, [])

  const register = useCallback(
    async (input: {
      email: string
      password: string
      first_name: string
      last_name: string
    }): Promise<AuthCustomer> => {
      const normalizedEmail = input.email.trim().toLowerCase()
      try {
        // 严格按 Medusa v2 三步注册：register -> customer.create -> login 换取含 actor_id 的正式 JWT
        await medusa.auth.register("customer", "emailpass", {
          email: normalizedEmail,
          password: input.password,
        })
        await medusa.store.customer.create({
          email: normalizedEmail,
          first_name: input.first_name.trim(),
          last_name: input.last_name.trim(),
        })
        await medusa.auth.login("customer", "emailpass", {
          email: normalizedEmail,
          password: input.password,
        })
        const { customer: current } = await medusa.store.customer.retrieve()
        const normalized: AuthCustomer = {
          id: current.id,
          email: current.email,
          first_name: current.first_name,
          last_name: current.last_name,
        }
        setCustomer(normalized)
        return normalized
      } catch (err) {
        clearStoredJwtToken()
        throw new Error(extractErrorMessage(err, "Registration failed"))
      }
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await medusa.auth.logout()
    } catch {
      // 忽略远程登出异常，确保本地态清空
    } finally {
      clearStoredJwtToken()
      setCustomer(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      customer,
      loading,
      login,
      register,
      logout,
      refreshCustomer,
    }),
    [customer, loading, login, register, logout, refreshCustomer],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return ctx
}
