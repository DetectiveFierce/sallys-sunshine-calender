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

  it('allows appointments without provider details; only appointments may include them', () => {
    const bare = calendarEventSchema.safeParse({
      ...baseEvent,
      type: 'appointment',
      appointmentDetails: null,
    })
    expect(bare.success).toBe(true)

    const withDetails = calendarEventSchema.safeParse({
      ...baseEvent,
      type: 'appointment',
      appointmentDetails: { providerName: 'Dr. Lee', visitType: 'Checkup' },
    })
    expect(withDetails.success).toBe(true)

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

  it('rejects events that span more than one calendar day', () => {
    const multiDay = calendarEventSchema.safeParse({
      ...baseEvent,
      startAt: zonedDateTimeToUtc(2026, 4, 15, 22, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 16, 1, 0, 0),
    })
    expect(multiDay.success).toBe(false)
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
  it('allows an empty optional title', () => {
    const result = eventFormSchema.safeParse({
      type: 'visit',
      title: '',
      location: "Sally's House",
      startAt: baseEvent.startAt,
      endAt: baseEvent.endAt,
      assignedMemberId: null,
      attendeeNames: [],
      providerName: '',
      visitType: '',
      notes: '',
    })
    expect(result.success).toBe(true)
  })

  it('does not require provider fields for appointments or outings', () => {
    const outing = eventFormSchema.safeParse({
      type: 'outing',
      title: 'Park',
      location: '',
      startAt: baseEvent.startAt,
      endAt: baseEvent.endAt,
      assignedMemberId: null,
      attendeeNames: [],
      providerName: '',
      visitType: '',
      notes: '',
    })
    expect(outing.success).toBe(true)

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
    expect(appt.success).toBe(true)
  })

  it('rejects multi-day form ranges', () => {
    const multiDay = eventFormSchema.safeParse({
      type: 'visit',
      title: 'Overnight',
      location: "Sally's House",
      startAt: zonedDateTimeToUtc(2026, 4, 15, 22, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 16, 8, 0, 0),
      assignedMemberId: null,
      attendeeNames: [],
      providerName: '',
      visitType: '',
      notes: '',
    })
    expect(multiDay.success).toBe(false)
  })
})
