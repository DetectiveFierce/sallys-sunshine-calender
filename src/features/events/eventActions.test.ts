import { describe, expect, it } from 'vitest'
import { zonedDateTimeToUtc, getZonedParts, formatZonedDateKey } from '@/shared/dates'
import type { CalendarEvent } from './event'
import { buildCopyToNextSundayValues, buildDuplicateFormValues } from './eventActions'

const event: CalendarEvent = {
  id: 'e1',
  type: 'sunday_dinner',
  title: 'Dinner',
  location: 'Kitchen',
  startAt: zonedDateTimeToUtc(2026, 4, 12, 17, 0, 0), // Sunday
  endAt: zonedDateTimeToUtc(2026, 4, 12, 19, 0, 0),
  assignedMemberId: 'm1',
  attendeeNames: [],
  appointmentDetails: null,
  sundayDinnerDetails: {
    cookingNames: ['Aidan'],
    cleaningNames: ['Jim'],
    cookingDish: 'Lasagna',
  },
  notes: 'bring salad',
  coverage: null,
  status: 'active',
  createdBy: 'm1',
  lastUpdatedBy: 'm1',
  createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
}

describe('duplicate and copy-to-next-Sunday', () => {
  it('duplicates form values including notes and sunday dinner roles', () => {
    const values = buildDuplicateFormValues(event)
    expect(values.title).toBe('Dinner')
    expect(values.notes).toBe('bring salad')
    expect(values.location).toBe('Kitchen')
    expect(values.cookingNames).toEqual(['Aidan'])
    expect(values.cleaningNames).toEqual(['Jim'])
    expect(values.cookingDish).toBe('Lasagna')
  })

  it('shifts to the following Sunday keeping local times', () => {
    const values = buildCopyToNextSundayValues(event)
    expect(formatZonedDateKey(values.startAt)).toBe('2026-04-19')
    expect(getZonedParts(values.startAt).hour).toBe(17)
    expect(getZonedParts(values.endAt).hour).toBe(19)
  })

  it('from a mid-week event jumps to the coming Sunday', () => {
    const wednesday: CalendarEvent = {
      ...event,
      startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
    }
    const values = buildCopyToNextSundayValues(wednesday)
    expect(formatZonedDateKey(values.startAt)).toBe('2026-04-19')
  })
})
