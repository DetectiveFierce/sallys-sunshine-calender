import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth'

export async function signInWithEmail(
  auth: Auth,
  email: string,
  password: string,
): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
  return credential.user
}

export async function signOut(auth: Auth): Promise<void> {
  await firebaseSignOut(auth)
}
