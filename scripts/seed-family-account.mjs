/**
 * Create the single family Auth user + member profile in the Firebase emulators.
 *
 * Usage (emulators must already be running):
 *   pnpm seed
 */

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID ?? 'demo-sallys-sunshine'
const AUTH_HOST = 'http://127.0.0.1:9099'
const FIRESTORE_HOST = 'http://127.0.0.1:8080'

const ACCOUNT = {
  email: 'user@kopps.family',
  password: 'kopps-family',
  displayName: 'Kopps family',
  role: 'admin',
}

async function signUp() {
  const response = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ACCOUNT.email,
        password: ACCOUNT.password,
        returnSecureToken: true,
      }),
    },
  )
  if (response.ok) {
    const data = await response.json()
    return data.localId
  }

  const signIn = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ACCOUNT.email,
        password: ACCOUNT.password,
        returnSecureToken: true,
      }),
    },
  )
  if (!signIn.ok) {
    throw new Error(`Could not create or sign in family account: ${await signIn.text()}`)
  }
  const data = await signIn.json()
  return data.localId
}

async function putMember(uid) {
  const now = new Date().toISOString()
  const body = {
    fields: {
      displayName: { stringValue: ACCOUNT.displayName },
      email: { stringValue: ACCOUNT.email },
      role: { stringValue: ACCOUNT.role },
      active: { booleanValue: true },
      createdAt: { timestampValue: now },
      updatedAt: { timestampValue: now },
    },
  }
  const url = `${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/members/${uid}`
  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer owner',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`Could not write member profile: ${await response.text()}`)
  }
}

const uid = await signUp()
await putMember(uid)
console.log(`Family account ready.`)
console.log(`  Username: user`)
console.log(`  Password: kopps-family`)
console.log(`  Firebase email: ${ACCOUNT.email}`)
console.log(`  Member UID: ${uid}`)
