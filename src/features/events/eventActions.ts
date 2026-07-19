import { addZonedDays, getZonedParts } from '@/shared/dates'
import type { CalendarEvent } from './event'
import type { EventFormValues } from './eventSchema'

/** Prefill the event form for a same-time duplicate of an existing event. */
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
    cookingNames: [...(event.sundayDinnerDetails?.cookingNames ?? [])],
    cleaningNames: [...(event.sundayDinnerDetails?.cleaningNames ?? [])],
    cookingDish: event.sundayDinnerDetails?.cookingDish ?? '',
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
