/**
 * Seed Auth + Firestore emulators for Playwright critical-path tests.
 * Requires Auth (9099) and Firestore (8080) emulators.
 */

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID ?? 'demo-sallys-sunshine'
const AUTH_HOST = 'http://127.0.0.1:9099'
const FIRESTORE_HOST = 'http://127.0.0.1:8080'

export const SEED = {
  alice: {
    email: 'alice@example.com',
    password: 'password123',
    displayName: 'Alice',
    role: 'admin' as const,
  },
  bob: {
    email: 'bob@example.com',
    password: 'password123',
    displayName: 'Bob',
    role: 'member' as const,
  },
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
    // User may already exist — sign in instead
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

function timestampValue(date: Date) {
  const seconds = Math.floor(date.getTime() / 1000)
  const nanos = (date.getTime() % 1000) * 1e6
  return { timestampValue: `${new Date(seconds * 1000).toISOString().replace(/\.\d{3}Z$/, '')}Z`.replace(/Z$/, `.${String(nanos).padStart(9, '0')}Z`) }
}

// Simpler: use RFC3339 for firestore REST emulator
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
      // Emulator admin bypass for seeding (not production).
      Authorization: 'Bearer owner',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`Firestore member seed failed: ${await response.text()}`)
  }
}

export async function seedEmulators(): Promise<{ aliceUid: string; bobUid: string }> {
  const aliceUid = await signUp(SEED.alice.email, SEED.alice.password)
  const bobUid = await signUp(SEED.bob.email, SEED.bob.password)
  await putMember(aliceUid, {
    displayName: SEED.alice.displayName,
    email: SEED.alice.email,
    role: SEED.alice.role,
    active: true,
  })
  await putMember(bobUid, {
    displayName: SEED.bob.displayName,
    email: SEED.bob.email,
    role: SEED.bob.role,
    active: true,
  })
  return { aliceUid, bobUid }
}

// silence unused helper if tree-shaken
void timestampValue
