import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rules = readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8')

const PROJECT_ID = 'demo-sallys-sunshine-rules'
const ADMIN_UID = 'admin-uid'
const MEMBER_UID = 'member-uid'
const INACTIVE_UID = 'inactive-uid'
const STRANGER_UID = 'stranger-uid'

let testEnv: RulesTestEnvironment

function memberData(overrides: Record<string, unknown> = {}) {
  const now = Timestamp.now()
  return {
    displayName: 'Family Member',
    email: 'member@example.com',
    role: 'member',
    active: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  })
})

afterAll(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'members', ADMIN_UID), memberData({
      displayName: 'Admin Ada',
      email: 'admin@example.com',
      role: 'admin',
      active: true,
    }))
    await setDoc(doc(db, 'members', MEMBER_UID), memberData({
      displayName: 'Member Mo',
      email: 'member@example.com',
      role: 'member',
      active: true,
    }))
    await setDoc(doc(db, 'members', INACTIVE_UID), memberData({
      displayName: 'Inactive Ivy',
      email: 'inactive@example.com',
      role: 'member',
      active: false,
    }))
  })
})

describe('member security rules', () => {
  it('denies unauthenticated reads', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'members', MEMBER_UID)))
  })

  it('denies inactive member reads', async () => {
    const db = testEnv.authenticatedContext(INACTIVE_UID).firestore()
    await assertFails(getDoc(doc(db, 'members', MEMBER_UID)))
  })

  it('allows active members to read member profiles', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertSucceeds(getDoc(doc(db, 'members', ADMIN_UID)))
  })

  it('denies authenticated users without a member profile from reading others', async () => {
    const db = testEnv.authenticatedContext(STRANGER_UID).firestore()
    await assertFails(getDoc(doc(db, 'members', MEMBER_UID)))
  })

  it('allows a signed-in user to read their own missing member profile', async () => {
    const db = testEnv.authenticatedContext(STRANGER_UID).firestore()
    // Own get is allowed so the client can see exists=false instead of permission-denied.
    await assertSucceeds(getDoc(doc(db, 'members', STRANGER_UID)))
  })

  it('allows inactive members to read their own profile', async () => {
    const db = testEnv.authenticatedContext(INACTIVE_UID).firestore()
    await assertSucceeds(getDoc(doc(db, 'members', INACTIVE_UID)))
  })

  it('allows admins to create member profiles', async () => {
    const db = testEnv.authenticatedContext(ADMIN_UID).firestore()
    await assertSucceeds(
      setDoc(doc(db, 'members', 'new-member'), memberData({
        displayName: 'New Ned',
        email: 'new@example.com',
      })),
    )
  })

  it('denies non-admins from creating member profiles', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertFails(
      setDoc(doc(db, 'members', 'rogue-member'), memberData({
        displayName: 'Rogue',
        email: 'rogue@example.com',
        role: 'admin',
      })),
    )
  })

  it('denies members from promoting themselves to admin', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertFails(
      setDoc(doc(db, 'members', MEMBER_UID), memberData({
        displayName: 'Member Mo',
        email: 'member@example.com',
        role: 'admin',
        active: true,
      })),
    )
  })
})
