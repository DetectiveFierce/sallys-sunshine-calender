import type { CalendarEvent } from '@/features/events/event'
import { formatZonedDateKey, formatZonedDayHeading } from '@/shared/dates'

export type EventDayGroup = {
  dateKey: string
  heading: string
  events: CalendarEvent[]
}

/**
 * Group active events by calendar day in the application timezone.
 * Events are sorted ascending within each day; days are sorted ascending.
 * Only events with startAt >= fromInstant are included (upcoming / in-progress window).
 */
export function groupUpcomingEventsByDay(
  events: CalendarEvent[],
  fromInstant: Date,
): EventDayGroup[] {
  const upcoming = events
    .filter((event) => event.endAt > fromInstant)
    .slice()
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())

  const groups = new Map<string, EventDayGroup>()

  for (const event of upcoming) {
    const dateKey = formatZonedDateKey(event.startAt)
    const existing = groups.get(dateKey)
    if (existing) {
      existing.events.push(event)
    } else {
      groups.set(dateKey, {
        dateKey,
        heading: formatZonedDayHeading(event.startAt),
        events: [event],
      })
    }
  }

  return Array.from(groups.values())
}
