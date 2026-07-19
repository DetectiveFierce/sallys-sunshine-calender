/**
 * Seed Auth + Firestore emulators for Playwright and local single-account login.
 * Requires Auth (9099) and Firestore (8080) emulators.
 */

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID ?? 'demo-sallys-sunshine'
const AUTH_HOST = 'http://127.0.0.1:9099'
const FIRESTORE_HOST = 'http://127.0.0.1:8080'

/** Matches src/config/auth.ts — single shared family account. */
export const SEED = {
  username: 'user',
  password: 'kopps-family',
  email: 'user@kopps.family',
  displayName: 'Kopps family',
  role: 'admin' as const,
}

async function signUp(email: string, password: string): Promise<string> {
  const response = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  if (!response.ok) {
    const signIn = await fetch(
      `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    )
    if (!signIn.ok) {
      throw new Error(`Auth seed failed for ${email}: ${await signIn.text()}`)
    }
    const data = (await signIn.json()) as { localId: string }
    return data.localId
  }
  const data = (await response.json()) as { localId: string }
  return data.localId
}

function ts(date: Date) {
  return { timestampValue: date.toISOString() }
}

async function putMember(
  uid: string,
  profile: { displayName: string; email: string; role: string; active: boolean },
) {
  const now = new Date()
  const body = {
    fields: {
      displayName: { stringValue: profile.displayName },
      email: { stringValue: profile.email },
      role: { stringValue: profile.role },
      active: { booleanValue: profile.active },
      createdAt: ts(now),
      updatedAt: ts(now),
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
    throw new Error(`Firestore member seed failed: ${await response.text()}`)
  }
}

export async function seedEmulators(): Promise<{ uid: string }> {
  const uid = await signUp(SEED.email, SEED.password)
  await putMember(uid, {
    displayName: SEED.displayName,
    email: SEED.email,
    role: SEED.role,
    active: true,
  })
  return { uid }
}
