import type {
  DocumentData,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
  Timestamp,
} from 'firebase/firestore'
import { sanitizeAttendeeNames } from '@/config/familyRoster'
import type {
  CalendarEvent,
  CoverageStatus,
  EventStatus,
  EventType,
  SundayDinnerDetails,
} from './event'
import { calendarEventSchema } from './eventSchema'

function toDate(value: unknown, field: string): Date {
  if (value instanceof Date) {
    return value
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    return (value as Timestamp).toDate()
  }
  throw new Error(`Event field "${field}" is not a valid timestamp.`)
}

function optionalDate(value: unknown, field: string): Date | null {
  if (value === null || value === undefined) {
    return null
  }
  return toDate(value, field)
}

function readAttendeeNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  const names = value.filter((item): item is string => typeof item === 'string')
  return sanitizeAttendeeNames(names)
}

function readSundayDinnerDetails(value: unknown): SundayDinnerDetails | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value !== 'object') {
    return null
  }
  const raw = value as Record<string, unknown>
  return {
    cookingNames: readAttendeeNames(raw.cookingNames),
    cleaningNames: readAttendeeNames(raw.cleaningNames),
    cookingDish: typeof raw.cookingDish === 'string' ? raw.cookingDish : '',
  }
}

function writeSundayDinnerDetails(
  details: SundayDinnerDetails | null,
): DocumentData | null {
  if (!details) {
    return null
  }
  return {
    cookingNames: sanitizeAttendeeNames(details.cookingNames),
    cleaningNames: sanitizeAttendeeNames(details.cleaningNames),
    cookingDish: details.cookingDish.trim(),
  }
}

export const eventConverter: FirestoreDataConverter<CalendarEvent> = {
  toFirestore(event: CalendarEvent): DocumentData {
    return {
      type: event.type,
      title: event.title,
      location: event.location,
      startAt: event.startAt,
      endAt: event.endAt,
      assignedMemberId: event.assignedMemberId,
      attendeeNames: sanitizeAttendeeNames(event.attendeeNames),
      appointmentDetails: event.appointmentDetails,
      sundayDinnerDetails: writeSundayDinnerDetails(event.sundayDinnerDetails),
      notes: event.notes,
      coverage: event.coverage
        ? {
            status: event.coverage.status,
            originalMemberId: event.coverage.originalMemberId,
            replacementMemberId: event.coverage.replacementMemberId,
            requestedAt: event.coverage.requestedAt,
            coveredAt: event.coverage.coveredAt,
            message: event.coverage.message,
          }
        : null,
      status: event.status,
      createdBy: event.createdBy,
      lastUpdatedBy: event.lastUpdatedBy,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    }
  },

  fromFirestore(snapshot: QueryDocumentSnapshot, options?: SnapshotOptions): CalendarEvent {
    const data = snapshot.data(options)
    const coverageRaw = data.coverage as Record<string, unknown> | null | undefined
    const candidate = {
      id: snapshot.id,
      type: data.type as EventType,
      title: data.title as string,
      location: (data.location as string | null) ?? null,
      startAt: toDate(data.startAt, 'startAt'),
      endAt: toDate(data.endAt, 'endAt'),
      assignedMemberId: (data.assignedMemberId as string | null) ?? null,
      attendeeNames: readAttendeeNames(data.attendeeNames),
      appointmentDetails: (data.appointmentDetails as CalendarEvent['appointmentDetails']) ?? null,
      sundayDinnerDetails: readSundayDinnerDetails(data.sundayDinnerDetails),
      notes: (data.notes as string) ?? '',
      coverage: coverageRaw
        ? {
            status: coverageRaw.status as CoverageStatus,
            originalMemberId: coverageRaw.originalMemberId as string,
            replacementMemberId: (coverageRaw.replacementMemberId as string | null) ?? null,
            requestedAt: toDate(coverageRaw.requestedAt, 'coverage.requestedAt'),
            coveredAt: optionalDate(coverageRaw.coveredAt, 'coverage.coveredAt'),
            message: (coverageRaw.message as string) ?? '',
          }
        : null,
      status: data.status as EventStatus,
      createdBy: data.createdBy as string,
      lastUpdatedBy: data.lastUpdatedBy as string,
      createdAt: toDate(data.createdAt, 'createdAt'),
      updatedAt: toDate(data.updatedAt, 'updatedAt'),
    }
    return calendarEventSchema.parse(candidate)
  },
}
