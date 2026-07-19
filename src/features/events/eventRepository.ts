import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore'
import { sanitizeAttendeeNames } from '@/config/familyRoster'
import { addZonedDays, getZonedParts } from '@/shared/dates'
import type { CalendarEvent } from './event'
import { resolveEventTitle } from './event'
import { eventConverter } from './eventConverter'
import type { EventFormValues } from './eventSchema'

const EVENTS_COLLECTION = 'events'

export function eventsCollection(db: Firestore) {
  return collection(db, EVENTS_COLLECTION).withConverter(eventConverter)
}

export function eventDoc(db: Firestore, eventId: string) {
  return doc(db, EVENTS_COLLECTION, eventId).withConverter(eventConverter)
}

/**
 * Subscribe to active events intersecting [rangeStart, rangeEnd).
 * Queries by startAt with a 2-day lookback buffer, then filters endAt client-side.
 */
export function subscribeActiveEventsInRange(
  db: Firestore,
  rangeStart: Date,
  rangeEnd: Date,
  onChange: (events: CalendarEvent[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const bufferedStart = addZonedDays(rangeStart, -2)
  const q = query(
    eventsCollection(db),
    where('status', '==', 'active'),
    where('startAt', '>=', bufferedStart),
    where('startAt', '<', rangeEnd),
    orderBy('startAt', 'asc'),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const events = snapshot.docs
        .map((document) => document.data())
        .filter((event) => event.endAt > rangeStart && event.startAt < rangeEnd)
      onChange(events)
    },
    (error) => onError(error),
  )
}

export function subscribeOpenCoverageEvents(
  db: Firestore,
  onChange: (events: CalendarEvent[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    eventsCollection(db),
    where('status', '==', 'active'),
    where('coverage.status', '==', 'needed'),
    orderBy('coverage.requestedAt', 'asc'),
  )
  return onSnapshot(
    q,
    (snapshot) => onChange(snapshot.docs.map((document) => document.data())),
    (error) => onError(error),
  )
}

export async function getEventById(db: Firestore, eventId: string): Promise<CalendarEvent | null> {
  const snapshot = await getDoc(eventDoc(db, eventId))
  return snapshot.exists() ? snapshot.data() : null
}

export async function listAllEventsForExport(db: Firestore): Promise<CalendarEvent[]> {
  const snapshot = await getDocs(query(eventsCollection(db), orderBy('startAt', 'asc')))
  return snapshot.docs.map((document) => document.data())
}

function formToAppointmentDetails(values: EventFormValues) {
  if (values.type !== 'appointment') {
    return null
  }
  const providerName = values.providerName.trim()
  const visitType = values.visitType.trim()
  // Omit the block entirely when both optional fields are blank.
  if (!providerName && !visitType) {
    return null
  }
  return { providerName, visitType }
}

/**
 * Write a full event document in the exact shape Security Rules expect.
 * Uses plain setDoc (no converter) so Timestamps and nulls are explicit.
 */
function eventWritePayload(
  values: EventFormValues,
  meta: {
    createdBy: string
    lastUpdatedBy: string
    createdAt: Date
    updatedAt: Date
    status: CalendarEvent['status']
    coverage: CalendarEvent['coverage']
  },
) {
  return {
    type: values.type,
    title: resolveEventTitle(values.title, values.type),
    location: values.location.trim() ? values.location.trim() : null,
    startAt: Timestamp.fromDate(values.startAt),
    endAt: Timestamp.fromDate(values.endAt),
    assignedMemberId: values.assignedMemberId,
    attendeeNames: sanitizeAttendeeNames(values.attendeeNames ?? []),
    appointmentDetails: formToAppointmentDetails(values),
    notes: values.notes ?? '',
    coverage: meta.coverage
      ? {
          status: meta.coverage.status,
          originalMemberId: meta.coverage.originalMemberId,
          replacementMemberId: meta.coverage.replacementMemberId,
          requestedAt: Timestamp.fromDate(meta.coverage.requestedAt),
          coveredAt: meta.coverage.coveredAt
            ? Timestamp.fromDate(meta.coverage.coveredAt)
            : null,
          message: meta.coverage.message,
        }
      : null,
    status: meta.status,
    createdBy: meta.createdBy,
    lastUpdatedBy: meta.lastUpdatedBy,
    createdAt: Timestamp.fromDate(meta.createdAt),
    updatedAt: Timestamp.fromDate(meta.updatedAt),
  }
}

export async function createEvent(
  db: Firestore,
  values: EventFormValues,
  actorId: string,
): Promise<string> {
  const ref = doc(collection(db, EVENTS_COLLECTION))
  const now = new Date()
  await setDoc(
    ref,
    eventWritePayload(values, {
      createdBy: actorId,
      lastUpdatedBy: actorId,
      createdAt: now,
      updatedAt: now,
      status: 'active',
      coverage: null,
    }),
  )
  return ref.id
}

export async function updateEvent(
  db: Firestore,
  eventId: string,
  values: EventFormValues,
  actorId: string,
  _existing: CalendarEvent,
): Promise<void> {
  // Use updateDoc so createdBy / createdAt are never rewritten.
  // Rewriting createdAt via Date↔Timestamp can fail equality checks in Security Rules.
  await updateDoc(doc(db, EVENTS_COLLECTION, eventId), {
    type: values.type,
    title: resolveEventTitle(values.title, values.type),
    location: values.location.trim() ? values.location.trim() : null,
    startAt: Timestamp.fromDate(values.startAt),
    endAt: Timestamp.fromDate(values.endAt),
    assignedMemberId: values.assignedMemberId,
    attendeeNames: sanitizeAttendeeNames(values.attendeeNames ?? []),
    appointmentDetails: formToAppointmentDetails(values),
    notes: values.notes ?? '',
    lastUpdatedBy: actorId,
    updatedAt: Timestamp.now(),
  })
}

export async function softCancelEvent(
  db: Firestore,
  eventId: string,
  actorId: string,
): Promise<void> {
  await updateDoc(doc(db, EVENTS_COLLECTION, eventId), {
    status: 'cancelled',
    coverage: null,
    lastUpdatedBy: actorId,
    updatedAt: Timestamp.now(),
  })
}

export async function claimUnassignedEvent(
  db: Firestore,
  eventId: string,
  actorId: string,
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = eventDoc(db, eventId)
    const snap = await tx.get(ref)
    if (!snap.exists()) {
      throw new Error('Event not found.')
    }
    const event = snap.data()
    if (event.status !== 'active') {
      throw new Error('Only active events can be claimed.')
    }
    if (event.assignedMemberId) {
      throw new Error('This event already has a responsible member.')
    }
    tx.update(ref, {
      assignedMemberId: actorId,
      lastUpdatedBy: actorId,
      updatedAt: new Date(),
    })
  })
}

export async function requestCoverage(
  db: Firestore,
  eventId: string,
  actorId: string,
  message: string,
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = eventDoc(db, eventId)
    const snap = await tx.get(ref)
    if (!snap.exists()) {
      throw new Error('Event not found.')
    }
    const event = snap.data()
    if (event.status !== 'active') {
      throw new Error('Cancelled events cannot request coverage.')
    }
    if (event.assignedMemberId !== actorId) {
      throw new Error('Only the responsible member can request a substitute.')
    }
    if (event.coverage?.status === 'needed') {
      throw new Error('A substitute request is already open.')
    }
    tx.update(ref, {
      coverage: {
        status: 'needed',
        originalMemberId: actorId,
        replacementMemberId: null,
        requestedAt: new Date(),
        coveredAt: null,
        message: message.trim(),
      },
      lastUpdatedBy: actorId,
      updatedAt: new Date(),
    })
  })
}

export async function cancelCoverageRequest(
  db: Firestore,
  eventId: string,
  actorId: string,
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = eventDoc(db, eventId)
    const snap = await tx.get(ref)
    if (!snap.exists()) {
      throw new Error('Event not found.')
    }
    const event = snap.data()
    if (event.coverage?.status !== 'needed') {
      throw new Error('There is no open substitute request.')
    }
    if (event.coverage.originalMemberId !== actorId) {
      throw new Error('Only the person who requested coverage can cancel it.')
    }
    tx.update(ref, {
      coverage: null,
      lastUpdatedBy: actorId,
      updatedAt: new Date(),
    })
  })
}

/** First successful claim wins; Security Rules also enforce the transition. */
export async function claimCoverage(db: Firestore, eventId: string, actorId: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = eventDoc(db, eventId)
    const snap = await tx.get(ref)
    if (!snap.exists()) {
      throw new Error('Event not found.')
    }
    const event = snap.data()
    if (event.status !== 'active') {
      throw new Error('This event is no longer active.')
    }
    if (event.coverage?.status !== 'needed') {
      throw new Error('Someone already covered this, or the request was cancelled.')
    }
    if (event.coverage.originalMemberId === actorId) {
      throw new Error('You cannot cover your own request.')
    }
    tx.update(ref, {
      assignedMemberId: actorId,
      coverage: {
        status: 'covered',
        originalMemberId: event.coverage.originalMemberId,
        replacementMemberId: actorId,
        requestedAt: event.coverage.requestedAt,
        coveredAt: new Date(),
        message: event.coverage.message,
      },
      lastUpdatedBy: actorId,
      updatedAt: new Date(),
    })
  })
}

export function buildDuplicateFormValues(event: CalendarEvent): EventFormValues {
  return {
    type: event.type,
    title: event.title,
    location: event.location ?? '',
    startAt: event.startAt,
    endAt: event.endAt,
    assignedMemberId: event.assignedMemberId,
    attendeeNames: [...event.attendeeNames],
    providerName: event.appointmentDetails?.providerName ?? '',
    visitType: event.appointmentDetails?.visitType ?? '',
    notes: event.notes,
  }
}

/** Same local times on the next Sunday after the event's local day. */
export function buildCopyToNextSundayValues(event: CalendarEvent): EventFormValues {
  const base = buildDuplicateFormValues(event)
  const parts = getZonedParts(event.startAt)
  const localDate = new Date(parts.year, parts.month - 1, parts.day)
  const dow = localDate.getDay()
  const daysUntilNextSunday = dow === 0 ? 7 : 7 - dow
  const durationMs = event.endAt.getTime() - event.startAt.getTime()
  const newStart = addZonedDays(event.startAt, daysUntilNextSunday)
  const newEnd = new Date(newStart.getTime() + durationMs)
  return {
    ...base,
    startAt: newStart,
    endAt: newEnd,
  }
}
