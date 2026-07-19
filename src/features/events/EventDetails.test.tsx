import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { zonedDateTimeToUtc } from '@/shared/dates'
import type { CalendarEvent } from './event'
import { EventDetails } from './EventDetails'

const event: CalendarEvent = {
  id: 'e1',
  type: 'appointment',
  title: 'Dentist',
  location: 'Clinic',
  startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
  endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
  assignedMemberId: 'm1',
  attendeeNames: ['Aidan', 'Jim'],
  appointmentDetails: { providerName: 'Dr. Lee', visitType: 'Cleaning' },
  notes: 'Bring insurance card',
  coverage: null,
  status: 'active',
  createdBy: 'm1',
  lastUpdatedBy: 'm1',
  createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
}

const members = [
  {
    id: 'm1',
    displayName: 'Aunt Sally',
    email: 'sally@example.com',
    role: 'member' as const,
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]

describe('EventDetails', () => {
  it('shows notes in details', () => {
    render(
      <EventDetails
        event={event}
        members={members}
        currentMemberId="m1"
        isAdmin={false}
        onEdit={vi.fn()}
        onCancelEvent={vi.fn()}
        onRequestCoverage={vi.fn()}
        onCancelCoverage={vi.fn()}
        onClaimCoverage={vi.fn()}
        onClaimUnassigned={vi.fn()}
        onDuplicate={vi.fn()}
        onCopyNextSunday={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByTestId('event-notes')).toHaveTextContent(/bring insurance card/i)
    expect(screen.getByTestId('event-attendees')).toHaveTextContent(/aidan/i)
    expect(screen.getByTestId('event-attendees')).toHaveTextContent(/jim/i)
    expect(screen.getByText(/dr\. lee/i)).toBeInTheDocument()
  })
})
