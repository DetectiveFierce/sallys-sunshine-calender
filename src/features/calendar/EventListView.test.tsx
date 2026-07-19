import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CalendarEvent } from '@/features/events/event'
import { zonedDateTimeToUtc } from '@/shared/dates'
import { EventListView } from './EventListView'

function makeEvent(overrides: Partial<CalendarEvent> & Pick<CalendarEvent, 'id' | 'startAt' | 'endAt'>): CalendarEvent {
  return {
    type: 'outing',
    title: overrides.title ?? 'Park walk',
    location: 'City park',
    assignedMemberId: 'm1',
    attendeeNames: ['Aidan'],
    appointmentDetails: null,
    sundayDinnerDetails: null,
    notes: 'Bring water',
    coverage: null,
    status: 'active',
    createdBy: 'm1',
    lastUpdatedBy: 'm1',
    createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
    updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
    ...overrides,
  }
}

describe('EventListView', () => {
  it('renders upcoming events grouped by day and opens details on select', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const from = zonedDateTimeToUtc(2026, 4, 15, 8, 0, 0)

    render(
      <EventListView
        events={[
          makeEvent({
            id: 'e1',
            startAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
            endAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
          }),
          makeEvent({
            id: 'e2',
            title: 'Sunday dinner',
            type: 'sunday_dinner',
            startAt: zonedDateTimeToUtc(2026, 4, 16, 17, 0, 0),
            endAt: zonedDateTimeToUtc(2026, 4, 16, 19, 0, 0),
            location: null,
            notes: '',
            attendeeNames: [],
            sundayDinnerDetails: {
              cookingNames: ['Aidan'],
              cleaningNames: ['Jim'],
              cookingDish: 'Pot roast',
            },
          }),
        ]}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        fromInstant={from}
        onSelectEvent={onSelect}
      />,
    )

    expect(screen.getByTestId('event-list-view')).toBeInTheDocument()
    expect(screen.getByText(/park walk/i)).toBeInTheDocument()
    expect(screen.getByText(/sunday dinner/i)).toBeInTheDocument()
    expect(screen.queryByText(/substitute needed/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /park walk/i }))
    expect(onSelect).toHaveBeenCalledWith('e1')
  })

  it('shows substitute needed when coverage is open', () => {
    const from = zonedDateTimeToUtc(2026, 4, 15, 8, 0, 0)
    render(
      <EventListView
        events={[
          makeEvent({
            id: 'e1',
            startAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
            endAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
            coverage: {
              status: 'needed',
              originalMemberId: 'm1',
              replacementMemberId: null,
              requestedAt: from,
              coveredAt: null,
              message: '',
            },
          }),
        ]}
        memberNames={new Map([['m1', 'Aunt Sally']])}
        fromInstant={from}
        onSelectEvent={vi.fn()}
      />,
    )

    expect(screen.getByText(/substitute needed/i)).toBeInTheDocument()
  })
})
