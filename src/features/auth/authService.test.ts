import { describe, expect, it, vi, beforeEach } from 'vitest'
import { FAMILY_AUTH_EMAIL, FAMILY_PASSWORD } from '@/config/auth'
import { FamilyLoginError, signInWithUsernamePassword } from './authService'

const signInWithEmailAndPassword = vi.fn()

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: (...args: unknown[]) => signInWithEmailAndPassword(...args),
  signOut: vi.fn(),
}))

describe('signInWithUsernamePassword', () => {
  const auth = {} as never

  beforeEach(() => {
    signInWithEmailAndPassword.mockReset()
    signInWithEmailAndPassword.mockResolvedValue({ user: { uid: 'uid-1' } })
  })

  it('rejects invalid usernames or passwords without calling Firebase', async () => {
    await expect(signInWithUsernamePassword(auth, 'wrong', 'kopps-family')).rejects.toBeInstanceOf(
      FamilyLoginError,
    )
    await expect(signInWithUsernamePassword(auth, 'user', 'wrong')).rejects.toBeInstanceOf(
      FamilyLoginError,
    )
    expect(signInWithEmailAndPassword).not.toHaveBeenCalled()
  })

  it('signs into Firebase with the mapped email for the family account', async () => {
    const user = await signInWithUsernamePassword(auth, 'user', 'kopps-family')
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      FAMILY_AUTH_EMAIL,
      FAMILY_PASSWORD,
    )
    expect(user).toEqual({ uid: 'uid-1' })
  })

  it('accepts username case-insensitively', async () => {
    await signInWithUsernamePassword(auth, 'User', 'kopps-family')
    expect(signInWithEmailAndPassword).toHaveBeenCalled()
  })
})
