import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { getFirebaseClient } from '@/shared/firebase/config'
import type { Member } from '@/features/members/member'
import { getMemberById } from '@/features/members/memberRepository'
import { AuthContext, type AuthStatus } from './authContext'
import { getSignInErrorMessage } from './authErrors'
import {
  signInWithUsernamePassword,
  signOut as signOutService,
} from './authService'

export type AuthProviderProps = {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<User | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const { auth, db } = getFirebaseClient()
    let cancelled = false

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (cancelled) {
        return
      }

      setUser(nextUser)
      setErrorMessage(null)

      if (!nextUser) {
        setMember(null)
        setStatus('signed_out')
        return
      }

      setStatus('signed_in_loading_member')

      try {
        const profile = await getMemberById(db, nextUser.uid)
        if (cancelled) {
          return
        }

        if (!profile) {
          setMember(null)
          setStatus('signed_in_missing_member')
          return
        }

        setMember(profile)
        setStatus(profile.active ? 'signed_in_active' : 'signed_in_inactive')
      } catch (error) {
        if (cancelled) {
          return
        }

        setMember(null)
        setStatus('error')
        const raw = error instanceof Error ? error.message : ''
        // Permission errors usually mean the emulator rules need a restart or the
        // family member document was never seeded (pnpm seed).
        if (/permission|insufficient|evaluation error/i.test(raw)) {
          setErrorMessage(
            'Could not load your family profile. If you are using emulators, restart them and run: pnpm seed',
          )
        } else {
          setErrorMessage(
            raw || 'Could not load your family profile. Please try again.',
          )
        }
      }
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (username: string, password: string) => {
    const { auth } = getFirebaseClient()
    setErrorMessage(null)

    try {
      await signInWithUsernamePassword(auth, username, password)
    } catch (error) {
      setErrorMessage(getSignInErrorMessage(error))
      throw error
    }
  }, [])

  const signOut = useCallback(async () => {
    const { auth } = getFirebaseClient()
    setErrorMessage(null)
    await signOutService(auth)
  }, [])

  const clearError = useCallback(() => {
    setErrorMessage(null)
  }, [])

  const value = useMemo(
    () => ({
      status,
      user,
      member,
      errorMessage,
      signIn,
      signOut,
      clearError,
    }),
    [status, user, member, errorMessage, signIn, signOut, clearError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
