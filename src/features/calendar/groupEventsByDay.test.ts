import { describe, expect, it } from 'vitest'
import type { CalendarEvent } from '@/features/events/event'
import { zonedDateTimeToUtc } from '@/shared/dates'
import { groupUpcomingEventsByDay } from './groupEventsByDay'

function makeEvent(overrides: Partial<CalendarEvent> & Pick<CalendarEvent, 'id' | 'startAt' | 'endAt'>): CalendarEvent {
  return {
    type: 'general',
    title: overrides.title ?? overrides.id,
    location: null,
    assignedMemberId: null,
    attendeeNames: [],
    appointmentDetails: null,
    sundayDinnerDetails: null,
    notes: '',
    coverage: null,
    status: 'active',
    createdBy: 'm1',
    lastUpdatedBy: 'm1',
    createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
    updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
    ...overrides,
  }
}

describe('groupUpcomingEventsByDay', () => {
  it('groups events by day and sorts within each day', () => {
    const from = zonedDateTimeToUtc(2026, 4, 15, 8, 0, 0)
    const groups = groupUpcomingEventsByDay(
      [
        makeEvent({
          id: 'late',
          startAt: zonedDateTimeToUtc(2026, 4, 15, 14, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 15, 15, 0, 0),
        }),
        makeEvent({
          id: 'early',
          startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
        }),
        makeEvent({
          id: 'tomorrow',
          startAt: zonedDateTimeToUtc(2026, 4, 16, 11, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 16, 12, 0, 0),
        }),
      ],
      from,
    )

    expect(groups).toHaveLength(2)
    expect(groups[0]!.dateKey).toBe('2026-04-15')
    expect(groups[0]!.events.map((e) => e.id)).toEqual(['early', 'late'])
    expect(groups[1]!.dateKey).toBe('2026-04-16')
    expect(groups[1]!.events.map((e) => e.id)).toEqual(['tomorrow'])
  })

  it('excludes events that already ended before fromInstant', () => {
    const from = zonedDateTimeToUtc(2026, 4, 15, 12, 0, 0)
    const groups = groupUpcomingEventsByDay(
      [
        makeEvent({
          id: 'past',
          startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
        }),
        makeEvent({
          id: 'in-progress',
          startAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 15, 13, 0, 0),
        }),
        makeEvent({
          id: 'future',
          startAt: zonedDateTimeToUtc(2026, 4, 15, 14, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 15, 15, 0, 0),
        }),
      ],
      from,
    )

    expect(groups).toHaveLength(1)
    expect(groups[0]!.events.map((e) => e.id)).toEqual(['in-progress', 'future'])
  })

  it('returns an empty list when nothing is upcoming', () => {
    const from = zonedDateTimeToUtc(2026, 4, 20, 12, 0, 0)
    const groups = groupUpcomingEventsByDay(
      [
        makeEvent({
          id: 'past',
          startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
          endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
        }),
      ],
      from,
    )
    expect(groups).toEqual([])
  })
})
