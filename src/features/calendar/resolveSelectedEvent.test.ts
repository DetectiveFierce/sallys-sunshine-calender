import { describe, expect, it } from 'vitest'
import { zonedDateTimeToUtc } from '@/shared/dates'
import type { CalendarEvent } from '@/features/events/event'
import { resolveSelectedEvent } from './resolveSelectedEvent'

function event(id: string, title: string): CalendarEvent {
  return {
    id,
    type: 'visit',
    title,
    location: null,
    startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
    endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
    assignedMemberId: 'm1',
    attendeeNames: [],
    appointmentDetails: null,
    sundayDinnerDetails: null,
    notes: '',
    coverage: {
      status: 'needed',
      originalMemberId: 'm1',
      replacementMemberId: null,
      requestedAt: zonedDateTimeToUtc(2026, 4, 14, 12, 0, 0),
      coveredAt: null,
      message: '',
    },
    status: 'active',
    createdBy: 'm1',
    lastUpdatedBy: 'm1',
    createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
    updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  }
}

describe('resolveSelectedEvent', () => {
  it('finds events in the week-scoped list', () => {
    const week = [event('in-week', 'This week')]
    expect(resolveSelectedEvent('in-week', week, [])?.title).toBe('This week')
  })

  it('falls back to open coverage when the event is outside the visible week', () => {
    const open = [event('out-of-week', 'Needs cover')]
    expect(resolveSelectedEvent('out-of-week', [], open)?.title).toBe('Needs cover')
  })

  it('prefers the week list when both contain the id', () => {
    const week = [event('shared', 'From week')]
    const open = [event('shared', 'From coverage')]
    expect(resolveSelectedEvent('shared', week, open)?.title).toBe('From week')
  })

  it('returns null when neither source has the event', () => {
    expect(resolveSelectedEvent('missing', [], [])).toBeNull()
  })
})
