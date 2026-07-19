import { getZonedParts, zonedDateTimeToUtc } from '@/shared/dates'
import { DEFAULT_VISIT_LOCATION, type EventType } from './event'
import type { EventFormValues } from './eventSchema'

export function defaultFormValues(options?: {
  startAt?: Date
  assignedMemberId?: string | null
  attendeeNames?: string[]
}): EventFormValues {
  const start =
    options?.startAt ??
    (() => {
      const now = new Date()
      const parts = getZonedParts(now)
      const roundedMinute = Math.floor(parts.minute / 15) * 15
      return zonedDateTimeToUtc(parts.year, parts.month, parts.day, parts.hour, roundedMinute, 0)
    })()

  // Events are single-day: default end is one hour later, clamped to the same calendar day.
  const startParts = getZonedParts(start)
  const end = defaultEndOnSameDay(startParts)

  return {
    type: 'visit',
    title: '',
    location: DEFAULT_VISIT_LOCATION,
    startAt: start,
    endAt: end,
    assignedMemberId: options?.assignedMemberId ?? null,
    attendeeNames: options?.attendeeNames ?? [],
    providerName: '',
    visitType: '',
    cookingNames: [],
    cleaningNames: [],
    cookingDish: '',
    notes: '',
  }
}

function defaultEndOnSameDay(start: {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}): Date {
  const preferredHour = start.hour + 1
  if (preferredHour < 24) {
    return zonedDateTimeToUtc(start.year, start.month, start.day, preferredHour, start.minute, 0)
  }
  // Start is 23:xx — use the latest same-day 15-minute slot after start.
  if (start.minute < 45) {
    return zonedDateTimeToUtc(start.year, start.month, start.day, 23, start.minute + 15, 0)
  }
  // 23:45 start has no later aligned end on the same day; keep a 15-minute duration
  // (callers creating events this late can adjust the date).
  return zonedDateTimeToUtc(start.year, start.month, start.day + 1, 0, 0, 0)
}

export function isSundayDinnerType(type: EventType): boolean {
  return type === 'sunday_dinner' || type === 'sunday_cleanup'
}
