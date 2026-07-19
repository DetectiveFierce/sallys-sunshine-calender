import { FirebaseError } from 'firebase/app'
import { FamilyLoginError } from './authService'

/**
 * Converts auth failures into plain-language messages for family members.
 */
export function getSignInErrorMessage(error: unknown): string {
  if (error instanceof FamilyLoginError) {
    return error.message
  }

  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact a family administrator.'
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
      case 'auth/invalid-login-credentials':
        return 'Username or password is incorrect. Please try again.'
      case 'auth/too-many-requests':
        return 'Too many sign-in attempts. Please wait a moment and try again.'
      case 'auth/network-request-failed':
        return 'Network problem while signing in. Check your connection and try again.'
      default:
        return 'Sign-in failed. Please try again.'
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Sign-in failed. Please try again.'
}
