import { getZonedParts, zonedDateTimeToUtc } from '@/shared/dates'
import type { EventType } from './event'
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
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  return {
    type: 'general',
    title: '',
    location: '',
    startAt: start,
    endAt: end,
    assignedMemberId: options?.assignedMemberId ?? null,
    attendeeNames: options?.attendeeNames ?? [],
    providerName: '',
    visitType: '',
    notes: '',
  }
}

export function isSundayDinnerType(type: EventType): boolean {
  return type === 'sunday_dinner' || type === 'sunday_cleanup'
}
