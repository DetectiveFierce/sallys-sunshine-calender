import type { CalendarEvent } from '@/features/events/event'

/**
 * Prefer the visible-range list, then open-coverage list (which is not week-scoped).
 * Returns null when neither source has the id — caller may fetch by id.
 */
export function resolveSelectedEvent(
  eventId: string,
  weekEvents: CalendarEvent[],
  openCoverageEvents: CalendarEvent[],
): CalendarEvent | null {
  return (
    weekEvents.find((event) => event.id === eventId) ??
    openCoverageEvents.find((event) => event.id === eventId) ??
    null
  )
}
