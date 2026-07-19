import { createContext } from 'react'
import type { User } from 'firebase/auth'
import type { Member } from '@/features/members/member'

export type AuthStatus =
  | 'loading'
  | 'signed_out'
  | 'signed_in_loading_member'
  | 'signed_in_active'
  | 'signed_in_inactive'
  | 'signed_in_missing_member'
  | 'error'

export type AuthContextValue = {
  status: AuthStatus
  user: User | null
  member: Member | null
  errorMessage: string | null
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  clearError: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
