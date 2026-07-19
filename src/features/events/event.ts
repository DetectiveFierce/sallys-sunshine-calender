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

/** Sunday-dinner-only roles and dish note (replaces the generic people field). */
export type SundayDinnerDetails = {
  /** Family roster names cooking this dinner. */
  cookingNames: string[]
  /** Family roster names cleaning up. */
  cleaningNames: string[]
  /** Optional description of the meal. */
  cookingDish: string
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
  /** Present only for sunday_dinner events. */
  sundayDinnerDetails: SundayDinnerDetails | null
  notes: string
  coverage: EventCoverage | null
  status: EventStatus
  createdBy: string
  lastUpdatedBy: string
  createdAt: Date
  updatedAt: Date
}

/**
 * Human-readable people list for cards and labels.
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

/**
 * Roster people considered "on" an event for coverage and list summaries.
 * Sunday dinner uses Cooking + Cleaning; other types use attendeeNames.
 */
export function eventPeopleNames(
  event: Pick<CalendarEvent, 'type' | 'attendeeNames' | 'sundayDinnerDetails'>,
): string[] {
  if (event.type === 'sunday_dinner') {
    const details = event.sundayDinnerDetails
    if (!details) {
      return []
    }
    const seen = new Set<string>()
    const names: string[] = []
    for (const name of [...details.cookingNames, ...details.cleaningNames]) {
      if (!seen.has(name)) {
        seen.add(name)
        names.push(name)
      }
    }
    return names
  }
  return event.attendeeNames
}

/** Cooking / Cleaning line for sunday dinner cards and tooltips. */
export function formatSundayDinnerRoles(
  details: SundayDinnerDetails | null | undefined,
  options?: { maxVisible?: number },
): string | null {
  if (!details) {
    return null
  }
  const parts: string[] = []
  if (details.cookingNames.length > 0) {
    parts.push(`Cooking: ${formatAttendeeSummary(details.cookingNames, options?.maxVisible)}`)
  }
  if (details.cleaningNames.length > 0) {
    parts.push(`Cleaning: ${formatAttendeeSummary(details.cleaningNames, options?.maxVisible)}`)
  }
  return parts.length > 0 ? parts.join(' · ') : null
}

/**
 * Single people line for cards, list, and details.
 * Roster names only — empty people is treated as needing coverage elsewhere.
 */
export function formatEventPeople(
  event: Pick<CalendarEvent, 'type' | 'attendeeNames' | 'sundayDinnerDetails'>,
  _memberNames?: Map<string, string>,
  options?: { maxVisible?: number; emptyLabel?: string },
): string {
  if (event.type === 'sunday_dinner') {
    const roles = formatSundayDinnerRoles(
      event.sundayDinnerDetails,
      options?.maxVisible !== undefined ? { maxVisible: options.maxVisible } : undefined,
    )
    if (roles) {
      return roles
    }
    return options?.emptyLabel ?? 'No one listed'
  }
  if (event.attendeeNames.length > 0) {
    return formatAttendeeSummary(event.attendeeNames, options?.maxVisible)
  }
  return options?.emptyLabel ?? 'No one listed'
}

/** Why an active event is treated as needing coverage in the UI. */
export type CoverageNeedKind = 'substitute_request' | 'no_people'

type CoverageEventFields = Pick<
  CalendarEvent,
  'status' | 'type' | 'attendeeNames' | 'sundayDinnerDetails' | 'coverage'
>

/**
 * Active events need coverage when a substitute was requested, or when no
 * family roster people are listed yet (same visual treatment as a request).
 */
export function coverageNeedKind(event: CoverageEventFields): CoverageNeedKind | null {
  if (event.status !== 'active') {
    return null
  }
  if (event.coverage?.status === 'needed') {
    return 'substitute_request'
  }
  if (eventPeopleNames(event).length === 0) {
    return 'no_people'
  }
  return null
}

export function eventNeedsCoverage(event: CoverageEventFields): boolean {
  return coverageNeedKind(event) !== null
}

/** Label used on cards, list rows, and details when coverage is needed. */
export function coverageNeededLabel(event: CoverageEventFields): string | null {
  const kind = coverageNeedKind(event)
  if (!kind) {
    return null
  }
  return 'Substitute needed'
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
