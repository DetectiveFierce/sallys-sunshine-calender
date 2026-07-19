import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, Timestamp, updateDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rules = readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8')

const PROJECT_ID = 'demo-sallys-sunshine-events'
const ADMIN_UID = 'admin-uid'
const MEMBER_UID = 'member-uid'
const OTHER_UID = 'other-uid'
const THIRD_UID = 'third-uid'

let testEnv: RulesTestEnvironment

const FIXED_CREATED = Timestamp.fromDate(new Date('2026-04-01T12:00:00.000Z'))
const FIXED_START = Timestamp.fromDate(new Date('2026-04-15T14:00:00.000Z'))
const FIXED_END = Timestamp.fromDate(new Date('2026-04-15T15:00:00.000Z'))
const FIXED_REQUESTED = Timestamp.fromDate(new Date('2026-04-14T12:00:00.000Z'))

const EVENT_TYPES = [
  'visit',
  'outing',
  'appointment',
  'sunday_dinner',
  'sunday_cleanup',
  'general',
] as const

function memberData(overrides: Record<string, unknown> = {}) {
  return {
    displayName: 'Family Member',
    email: 'member@example.com',
    role: 'member',
    active: true,
    createdAt: FIXED_CREATED,
    updatedAt: FIXED_CREATED,
    ...overrides,
  }
}

function eventData(overrides: Record<string, unknown> = {}) {
  return {
    type: 'visit',
    title: 'Morning visit',
    location: null,
    startAt: FIXED_START,
    endAt: FIXED_END,
    assignedMemberId: MEMBER_UID,
    attendeeNames: ['Aidan'],
    appointmentDetails: null,
    sundayDinnerDetails: null,
    notes: 'private',
    coverage: null,
    status: 'active',
    createdBy: MEMBER_UID,
    lastUpdatedBy: MEMBER_UID,
    createdAt: FIXED_CREATED,
    updatedAt: FIXED_CREATED,
    ...overrides,
  }
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules, host: '127.0.0.1', port: 8080 },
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
      displayName: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    }))
    await setDoc(doc(db, 'members', MEMBER_UID), memberData({
      displayName: 'Member',
      email: 'member@example.com',
    }))
    await setDoc(doc(db, 'members', OTHER_UID), memberData({
      displayName: 'Other',
      email: 'other@example.com',
    }))
    await setDoc(doc(db, 'members', THIRD_UID), memberData({
      displayName: 'Third',
      email: 'third@example.com',
    }))
    await setDoc(doc(db, 'events', 'event-1'), eventData())
  })
})

describe('event security rules', () => {
  it('denies unauthenticated event reads', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'events', 'event-1')))
  })

  it('allows active members to read events', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertSucceeds(getDoc(doc(db, 'events', 'event-1')))
  })

  it('allows valid event creation by active members', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertSucceeds(setDoc(doc(db, 'events', 'event-new'), eventData({ title: 'New visit' })))
  })

  it('allows active members to create every event type', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    for (const type of EVENT_TYPES) {
      await assertSucceeds(
        setDoc(
          doc(db, 'events', `type-${type}`),
          eventData({
            type,
            title: type,
            appointmentDetails: null,
            location: type === 'visit' ? "Sally's House" : null,
          }),
        ),
      )
    }
  })

  it('allows another active member to edit any event', async () => {
    const db = testEnv.authenticatedContext(OTHER_UID).firestore()
    await assertSucceeds(
      updateDoc(doc(db, 'events', 'event-1'), {
        title: 'Updated by other member',
        lastUpdatedBy: OTHER_UID,
        updatedAt: Timestamp.now(),
      }),
    )
  })

  it('rejects invalid event shapes (end before start)', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertFails(
      setDoc(
        doc(db, 'events', 'bad'),
        eventData({ startAt: FIXED_END, endAt: FIXED_START }),
      ),
    )
  })

  it('allows appointment without provider details', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertSucceeds(
      setDoc(
        doc(db, 'events', 'bare-appt'),
        eventData({ type: 'appointment', appointmentDetails: null }),
      ),
    )
  })

  it('allows sunday dinner with cooking and cleaning roles', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertSucceeds(
      setDoc(
        doc(db, 'events', 'sunday-dinner'),
        eventData({
          type: 'sunday_dinner',
          title: 'Sunday dinner',
          attendeeNames: [],
          sundayDinnerDetails: {
            cookingNames: ['Aidan'],
            cleaningNames: ['Jim'],
            cookingDish: 'Lasagna',
          },
        }),
      ),
    )
  })

  it('rejects cooking/cleaning details on non-sunday-dinner events', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore()
    await assertFails(
      setDoc(
        doc(db, 'events', 'bad-dinner'),
        eventData({
          type: 'visit',
          sundayDinnerDetails: {
            cookingNames: ['Aidan'],
            cleaningNames: [],
            cookingDish: '',
          },
        }),
      ),
    )
  })

  it('rejects unauthenticated creates', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(setDoc(doc(db, 'events', 'nope'), eventData({ createdBy: 'x', lastUpdatedBy: 'x' })))
  })

  it('allows admin overrides', async () => {
    const db = testEnv.authenticatedContext(ADMIN_UID).firestore()
    await assertSucceeds(
      updateDoc(doc(db, 'events', 'event-1'), {
        title: 'Admin fixed',
        lastUpdatedBy: ADMIN_UID,
        updatedAt: Timestamp.now(),
      }),
    )
  })

  it('allows a valid coverage claim and rejects a second claim via shape', async () => {
    const openCoverage = {
      status: 'needed',
      originalMemberId: MEMBER_UID,
      replacementMemberId: null,
      requestedAt: FIXED_REQUESTED,
      coveredAt: null,
      message: 'Running late',
    }

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, 'events', 'cover-2'), eventData({ coverage: openCoverage }))
    })

    const otherDb = testEnv.authenticatedContext(OTHER_UID).firestore()
    const coveredAt = Timestamp.now()
    await assertSucceeds(
      updateDoc(doc(otherDb, 'events', 'cover-2'), {
        assignedMemberId: OTHER_UID,
        coverage: {
          status: 'covered',
          originalMemberId: MEMBER_UID,
          replacementMemberId: OTHER_UID,
          requestedAt: FIXED_REQUESTED,
          coveredAt,
          message: 'Running late',
        },
        lastUpdatedBy: OTHER_UID,
        updatedAt: coveredAt,
      }),
    )

    // After claim, a concurrent overwrite of coverage is still allowed by family rules,
    // but invalid covered shapes (missing coveredAt) are rejected.
    const thirdDb = testEnv.authenticatedContext(THIRD_UID).firestore()
    await assertFails(
      updateDoc(doc(thirdDb, 'events', 'cover-2'), {
        assignedMemberId: THIRD_UID,
        coverage: {
          status: 'covered',
          originalMemberId: MEMBER_UID,
          replacementMemberId: THIRD_UID,
          requestedAt: FIXED_REQUESTED,
          coveredAt: null,
          message: 'Running late',
        },
        lastUpdatedBy: THIRD_UID,
        updatedAt: Timestamp.now(),
      }),
    )
  })
})
