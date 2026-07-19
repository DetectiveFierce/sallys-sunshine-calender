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

export function formatAttendeeSummary(names: string[], maxVisible = 3): string {
  if (names.length === 0) {
    return 'No one listed'
  }
  if (names.length <= maxVisible) {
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
  visit: 'Visit',
  outing: 'Outing',
  appointment: 'Appointment',
  sunday_dinner: 'Sunday dinner',
  sunday_cleanup: 'Sunday cleanup',
  general: 'General',
}

export function eventTypeLabel(type: EventType): string {
  return EVENT_TYPE_LABELS[type]
}

export function displayEventTitle(event: Pick<CalendarEvent, 'title' | 'type'>): string {
  const trimmed = event.title.trim()
  return trimmed.length > 0 ? trimmed : eventTypeLabel(event.type)
}
