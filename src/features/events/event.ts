export type EventType =
  | 'visit'
  | 'outing'
  | 'appointment'
  | 'sunday_dinner'
  | 'sunday_cleanup'
  | 'general'

export type EventStatus = 'active' | 'cancelled'

export type CoverageStatus = 'needed' | 'covered'

export type AppointmentDetails = {
  providerName: string
  visitType: string
}

export type EventCoverage = {
  status: CoverageStatus
  originalMemberId: string
  replacementMemberId: string | null
  requestedAt: Date
  coveredAt: Date | null
  message: string
}

export type CalendarEvent = {
  id: string
  type: EventType
  title: string
  location: string | null
  startAt: Date
  endAt: Date
  assignedMemberId: string | null
  /** Family people attending this event (names from the family roster). */
  attendeeNames: string[]
  appointmentDetails: AppointmentDetails | null
  notes: string
  coverage: EventCoverage | null
  status: EventStatus
  createdBy: string
  lastUpdatedBy: string
  createdAt: Date
  updatedAt: Date
}

/**
 * Human-readable attendee list for cards and labels.
 * By default lists everyone — cards clip with CSS when space runs out.
 * Pass maxVisible only when a hard cap is intentional (e.g. compact banners).
 */
export function formatAttendeeSummary(names: string[], maxVisible?: number): string {
  if (names.length === 0) {
    return 'No one listed'
  }
  if (maxVisible === undefined || names.length <= maxVisible) {
    return names.join(', ')
  }
  const visible = names.slice(0, maxVisible).join(', ')
  return `${visible} +${names.length - maxVisible}`
}

export const EVENT_TYPES: EventType[] = [
  'visit',
  'outing',
  'appointment',
  'sunday_dinner',
  'sunday_cleanup',
  'general',
]

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  visit: 'Visiting',
  outing: 'Outing',
  appointment: 'Appointment',
  sunday_dinner: 'Sunday dinner',
  sunday_cleanup: 'Sunday cleanup',
  general: 'General',
}

/** Default location prefilled when creating a Visiting event. */
export const DEFAULT_VISIT_LOCATION = "Sally's House"

export function eventTypeLabel(type: EventType): string {
  return EVENT_TYPE_LABELS[type]
}

/** Prefer a custom title; fall back to the event type label when none is provided. */
export function resolveEventTitle(title: string, type: EventType): string {
  const trimmed = title.trim()
  return trimmed.length > 0 ? trimmed : eventTypeLabel(type)
}

export function displayEventTitle(event: Pick<CalendarEvent, 'title' | 'type'>): string {
  return resolveEventTitle(event.title, event.type)
}
