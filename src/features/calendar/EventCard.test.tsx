import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { zonedDateTimeToUtc } from '@/shared/dates'
import type { CalendarEvent } from '@/features/events/event'
import { EventCard } from './EventCard'

const event: CalendarEvent = {
  id: 'e1',
  type: 'visit',
  title: 'Morning visit',
  location: null,
  startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
  endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
  assignedMemberId: 'm1',
  attendeeNames: ['Aidan', 'Jim'],
  appointmentDetails: null,
  notes: 'Secret medical detail',
  coverage: null,
  status: 'active',
  createdBy: 'm1',
  lastUpdatedBy: 'm1',
  createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
}

describe('EventCard', () => {
  it('shows type, time, and attendees but never notes', () => {
    render(
      <EventCard
        event={event}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByText(/morning visit/i)).toBeInTheDocument()
    expect(screen.getByText(/aidan, jim/i)).toBeInTheDocument()
    expect(screen.queryByText(/secret medical detail/i)).not.toBeInTheDocument()
  })

  it('shows substitute needed status with text', () => {
    render(
      <EventCard
        event={{
          ...event,
          coverage: {
            status: 'needed',
            originalMemberId: 'm1',
            replacementMemberId: null,
            requestedAt: event.createdAt,
            coveredAt: null,
            message: '',
          },
        }}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByText(/substitute needed/i)).toBeInTheDocument()
  })
})
