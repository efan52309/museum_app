import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: string
  email: string
  name: string
}

interface AuthState {
  user: User | null
  login: (email: string, password: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      login: (email: string, _password: string) => {
        const name = email.split('@')[0] || 'User'
        const user: User = { id: crypto.randomUUID(), email, name }
        set({ user })
      },
      logout: () => set({ user: null }),
    }),
    { name: 'auth' }
  )
)
