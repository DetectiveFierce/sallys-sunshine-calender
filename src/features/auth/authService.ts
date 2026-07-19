import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  FAMILY_AUTH_EMAIL,
  FAMILY_PASSWORD,
  isValidFamilyLogin,
} from '@/config/auth'

/**
 * Sign in with the shared family username/password.
 * Rejects anything other than the single configured account before calling Firebase.
 */
export async function signInWithUsernamePassword(
  auth: Auth,
  username: string,
  password: string,
): Promise<User> {
  if (!isValidFamilyLogin(username, password)) {
    throw new FamilyLoginError('Username or password is incorrect. Please try again.')
  }

  // Password matches the single family account; sign into Firebase with the mapped email.
  const credential = await signInWithEmailAndPassword(
    auth,
    FAMILY_AUTH_EMAIL,
    FAMILY_PASSWORD,
  )
  return credential.user
}

export async function signOut(auth: Auth): Promise<void> {
  await firebaseSignOut(auth)
}

export class FamilyLoginError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FamilyLoginError'
  }
}
