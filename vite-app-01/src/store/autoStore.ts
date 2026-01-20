// src/store/authStore.ts
import { create } from 'zustand'

export const useAuthStore = create(() => ({
  user: null,
  login: (_email: string, _password: string) => { /* logic */ },
  logout: () => ({ user: null }),
}))