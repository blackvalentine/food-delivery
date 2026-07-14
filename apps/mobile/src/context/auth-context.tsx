import { createContext, useContext, useState, useEffect } from 'react'
import { getToken, saveToken, deleteToken } from '@/lib/auth'
import { User, UserRole } from '@food-delivery/types'
import { api } from '@/lib/axios'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
}

interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  role: UserRole
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    checkExistingSession()
  }, [])

  async function checkExistingSession() {
    try {
      const token = await getToken()
      if (token) {
        const response = await api.get<User>('/auth/me')
        setUser(response.data)
      }
    } catch (error) {
      await deleteToken()
    } finally {
      setIsLoading(false)
    }
  }

  async function login(email: string, password: string) {
    const response = await api.post<{ user: User; token: string }>(
      '/auth/login',
      { email, password },
    )
    await saveToken(response.data.token)
    setUser(response.data.user)
  }

  async function register(data: RegisterData) {
    const response = await api.post('/auth/register', data)
    await saveToken(response.data.token)
    setUser(response.data.user)
  }

  async function logout() {
    await deleteToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
