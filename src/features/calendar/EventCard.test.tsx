import { fireEvent, render, screen } from '@testing-library/react'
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
  sundayDinnerDetails: null,
  notes: 'Secret medical detail',
  coverage: null,
  status: 'active',
  createdBy: 'm1',
  lastUpdatedBy: 'm1',
  createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
}

describe('EventCard', () => {
  it('shows title, time, and people on a tall enough card', () => {
    render(
      <EventCard
        event={event}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        cardHeightPx={120}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByText(/morning visit/i)).toBeInTheDocument()
    expect(screen.getByTestId('event-card-people')).toHaveTextContent(/aidan, jim/i)
  })

  it('lists every person without a +N truncation', () => {
    render(
      <EventCard
        event={{
          ...event,
          attendeeNames: ['Aidan', 'Jim', 'Pat', 'Sam'],
        }}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        cardHeightPx={160}
        onSelect={vi.fn()}
      />,
    )

    const people = screen.getByTestId('event-card-people')
    expect(people).toHaveTextContent('Aidan, Jim, Pat, Sam')
    expect(people).not.toHaveTextContent(/\+\d/)
  })

  it('omits notes when the card is too short to fit them without overlapping', () => {
    render(
      <EventCard
        event={event}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        cardHeightPx={36}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.queryByTestId('event-card-notes')).not.toBeInTheDocument()
  })

  it('shows notes when the card is tall enough', () => {
    render(
      <EventCard
        event={event}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        cardHeightPx={160}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByTestId('event-card-notes')).toHaveTextContent(/secret medical detail/i)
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
        cardHeightPx={140}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByText(/substitute needed/i)).toBeInTheDocument()
  })

  it('shows a full-detail tooltip near the cursor on hover', () => {
    render(
      <EventCard
        event={{
          ...event,
          location: "Sally's House",
          notes: 'Bring dessert',
        }}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        cardHeightPx={120}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.queryByTestId('event-hover-tooltip')).not.toBeInTheDocument()

    fireEvent.mouseEnter(screen.getByRole('button'), { clientX: 40, clientY: 60 })
    const tooltip = screen.getByTestId('event-hover-tooltip')
    expect(tooltip).toBeInTheDocument()
    expect(tooltip).toHaveTextContent(/morning visit/i)
    expect(tooltip).toHaveTextContent(/sally's house/i)
    expect(tooltip).toHaveTextContent(/bring dessert/i)
    expect(tooltip).toHaveTextContent(/People/)
    expect(tooltip).toHaveTextContent(/aidan/i)
    expect(tooltip).not.toHaveTextContent(/Responsible/)

    fireEvent.mouseLeave(screen.getByRole('button'))
    expect(screen.queryByTestId('event-hover-tooltip')).not.toBeInTheDocument()
  })
})
