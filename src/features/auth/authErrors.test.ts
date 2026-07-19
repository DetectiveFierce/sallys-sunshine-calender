import { FirebaseError } from 'firebase/app'
import { describe, expect, it } from 'vitest'
import { getSignInErrorMessage } from './authErrors'
import { FamilyLoginError } from './authService'

describe('getSignInErrorMessage', () => {
  it('returns the family login error message', () => {
    expect(getSignInErrorMessage(new FamilyLoginError('bad login'))).toBe('bad login')
  })

  it('returns a friendly message for invalid Firebase credentials', () => {
    const error = new FirebaseError('auth/invalid-credential', 'bad')
    expect(getSignInErrorMessage(error)).toMatch(/username or password is incorrect/i)
  })

  it('returns a network message for network failures', () => {
    const error = new FirebaseError('auth/network-request-failed', 'offline')
    expect(getSignInErrorMessage(error)).toMatch(/network problem/i)
  })
})
