import { initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'

export type FirebaseClient = {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

function requireEnv(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name]
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env.local and fill in Firebase values.`,
    )
  }
  return value
}

function readFirebaseConfig() {
  return {
    apiKey: requireEnv('VITE_FIREBASE_API_KEY'),
    authDomain: requireEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: requireEnv('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: requireEnv('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: requireEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: requireEnv('VITE_FIREBASE_APP_ID'),
  }
}

let client: FirebaseClient | null = null
let emulatorsConnected = false

/**
 * Returns a singleton Firebase client.
 * When VITE_USE_FIREBASE_EMULATORS is true, Auth and Firestore connect to local emulators.
 */
export function getFirebaseClient(): FirebaseClient {
  if (client) {
    return client
  }

  const app = initializeApp(readFirebaseConfig())
  const auth = getAuth(app)
  const db = getFirestore(app)

  if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true' && !emulatorsConnected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    emulatorsConnected = true
  }

  client = { app, auth, db }
  return client
}
