import {
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  where,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore'
import type { CalendarEvent } from '@/features/events/event'
import { eventDoc, eventsCollection } from '@/features/events/eventRepository'

/**
 * Subscribe to active events with an open substitute request.
 * Ordered by when coverage was requested (oldest first).
 */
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
export async function claimCoverage(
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
