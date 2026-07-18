import { FirebaseError } from 'firebase/app'
import { describe, expect, it } from 'vitest'
import { getSignInErrorMessage } from './authErrors'

describe('getSignInErrorMessage', () => {
  it('returns a friendly message for invalid credentials', () => {
    const error = new FirebaseError('auth/invalid-credential', 'bad')
    expect(getSignInErrorMessage(error)).toMatch(/email or password is incorrect/i)
  })

  it('returns a network message for network failures', () => {
    const error = new FirebaseError('auth/network-request-failed', 'offline')
    expect(getSignInErrorMessage(error)).toMatch(/network problem/i)
  })

  it('falls back for unknown errors', () => {
    expect(getSignInErrorMessage(new Error('boom'))).toBe('boom')
  })
})
