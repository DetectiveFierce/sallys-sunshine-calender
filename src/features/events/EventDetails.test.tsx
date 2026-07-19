import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  sundayDinnerDetails: null,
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
  it('shows notes, people, and appointment details in one people field', () => {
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
    expect(screen.getByTestId('event-people')).toHaveTextContent(/aidan/i)
    expect(screen.getByTestId('event-people')).toHaveTextContent(/jim/i)
    expect(screen.queryByTestId('event-coverage')).not.toBeInTheDocument()
    expect(screen.getByText(/dr\. lee/i)).toBeInTheDocument()
  })

  it('shows substitute needed when no people are listed', () => {
    render(
      <EventDetails
        event={{ ...event, attendeeNames: [], coverage: null }}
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

    expect(screen.getByTestId('event-people')).toHaveTextContent(/no one listed yet/i)
    expect(screen.getByTestId('event-coverage')).toHaveTextContent(/substitute needed/i)
  })

  it('shows cooking, dish, and cleaning for sunday dinner instead of people', () => {
    render(
      <EventDetails
        event={{
          ...event,
          type: 'sunday_dinner',
          title: 'Sunday dinner',
          attendeeNames: [],
          appointmentDetails: null,
          sundayDinnerDetails: {
            cookingNames: ['Aidan'],
            cleaningNames: ['Jim'],
            cookingDish: 'Lasagna',
          },
        }}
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

    expect(screen.queryByTestId('event-people')).not.toBeInTheDocument()
    expect(screen.getByTestId('event-cooking')).toHaveTextContent(/aidan/i)
    expect(screen.getByTestId('event-cooking-dish')).toHaveTextContent(/lasagna/i)
    expect(screen.getByTestId('event-cleaning')).toHaveTextContent(/jim/i)
  })

  it('collects an optional message before requesting coverage', async () => {
    const onRequestCoverage = vi.fn()
    const user = userEvent.setup()

    render(
      <EventDetails
        event={event}
        members={members}
        currentMemberId="m1"
        isAdmin={false}
        onEdit={vi.fn()}
        onCancelEvent={vi.fn()}
        onRequestCoverage={onRequestCoverage}
        onCancelCoverage={vi.fn()}
        onClaimCoverage={vi.fn()}
        onClaimUnassigned={vi.fn()}
        onDuplicate={vi.fn()}
        onCopyNextSunday={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /request a substitute/i }))
    expect(screen.getByTestId('coverage-request-form')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/message for the family/i), 'Running late')
    await user.click(screen.getByRole('button', { name: /send substitute request/i }))
    expect(onRequestCoverage).toHaveBeenCalledWith('Running late')
  })
})
