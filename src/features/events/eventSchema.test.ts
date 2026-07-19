import { describe, expect, it } from 'vitest'
import { zonedDateTimeToUtc } from '@/shared/dates'
import { calendarEventSchema, eventFormSchema } from './eventSchema'

const baseEvent = {
  id: 'e1',
  type: 'visit' as const,
  title: 'Morning visit',
  location: null,
  startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
  endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
  assignedMemberId: 'm1',
  attendeeNames: ['Aidan'],
  appointmentDetails: null,
  notes: 'private note',
  coverage: null,
  status: 'active' as const,
  createdBy: 'm1',
  lastUpdatedBy: 'm1',
  createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
}

describe('calendarEventSchema', () => {
  it('accepts a valid visit event', () => {
    expect(calendarEventSchema.safeParse(baseEvent).success).toBe(true)
  })

  it('requires appointment details for appointments only', () => {
    const missing = calendarEventSchema.safeParse({
      ...baseEvent,
      type: 'appointment',
      appointmentDetails: null,
    })
    expect(missing.success).toBe(false)

    const ok = calendarEventSchema.safeParse({
      ...baseEvent,
      type: 'appointment',
      appointmentDetails: { providerName: 'Dr. Lee', visitType: 'Checkup' },
    })
    expect(ok.success).toBe(true)

    const extra = calendarEventSchema.safeParse({
      ...baseEvent,
      type: 'visit',
      appointmentDetails: { providerName: 'Dr. Lee', visitType: 'Checkup' },
    })
    expect(extra.success).toBe(false)
  })

  it('rejects end before start and unaligned minutes', () => {
    const inverted = calendarEventSchema.safeParse({
      ...baseEvent,
      endAt: zonedDateTimeToUtc(2026, 4, 15, 8, 0, 0),
    })
    expect(inverted.success).toBe(false)

    const unaligned = calendarEventSchema.safeParse({
      ...baseEvent,
      startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 7, 0),
    })
    expect(unaligned.success).toBe(false)
  })

  it('validates covered coverage shape', () => {
    const bad = calendarEventSchema.safeParse({
      ...baseEvent,
      coverage: {
        status: 'covered',
        originalMemberId: 'm1',
        replacementMemberId: null,
        requestedAt: baseEvent.createdAt,
        coveredAt: null,
        message: '',
      },
    })
    expect(bad.success).toBe(false)

    const ok = calendarEventSchema.safeParse({
      ...baseEvent,
      assignedMemberId: 'm2',
      coverage: {
        status: 'covered',
        originalMemberId: 'm1',
        replacementMemberId: 'm2',
        requestedAt: baseEvent.createdAt,
        coveredAt: baseEvent.updatedAt,
        message: 'Running late',
      },
    })
    expect(ok.success).toBe(true)
  })
})

describe('eventFormSchema', () => {
  it('requires provider fields only for appointments', () => {
    const visit = eventFormSchema.safeParse({
      type: 'visit',
      title: 'Visit',
      location: '',
      startAt: baseEvent.startAt,
      endAt: baseEvent.endAt,
      assignedMemberId: null,
      attendeeNames: [],
      providerName: '',
      visitType: '',
      notes: '',
    })
    expect(visit.success).toBe(true)

    const appt = eventFormSchema.safeParse({
      type: 'appointment',
      title: 'Appt',
      location: '',
      startAt: baseEvent.startAt,
      endAt: baseEvent.endAt,
      assignedMemberId: 'm1',
      attendeeNames: ['Aidan'],
      providerName: '',
      visitType: '',
      notes: 'n',
    })
    expect(appt.success).toBe(false)
  })
})
