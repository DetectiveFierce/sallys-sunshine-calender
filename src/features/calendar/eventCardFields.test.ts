import { describe, expect, it } from 'vitest'
import { zonedDateTimeToUtc } from '@/shared/dates'
import type { CalendarEvent } from '@/features/events/event'
import { buildEventCardFields, packEventCardFields } from './eventCardFields'

const base: CalendarEvent = {
  id: 'e1',
  type: 'visit',
  title: '',
  location: "Sally's House",
  startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
  endAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
  assignedMemberId: 'm1',
  attendeeNames: ['Aidan', 'Jim', 'Pat'],
  appointmentDetails: null,
  notes: 'Park after lunch',
  coverage: null,
  status: 'active',
  createdBy: 'm1',
  lastUpdatedBy: 'm1',
  createdAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
  updatedAt: zonedDateTimeToUtc(2026, 4, 1, 12, 0, 0),
}

const names = new Map([['m1', 'Aunt Sally']])

describe('buildEventCardFields', () => {
  it('only includes defined fields and lists all attendees', () => {
    const fields = buildEventCardFields(base, names)
    const keys = fields.map((field) => field.key)
    expect(keys).toContain('title')
    expect(keys).toContain('time')
    expect(keys).toContain('attendees')
    expect(keys).toContain('location')
    expect(keys).toContain('responsible')
    expect(keys).toContain('notes')
    expect(keys).not.toContain('appointment')
    expect(fields.find((field) => field.key === 'attendees')?.text).toBe('Aidan, Jim, Pat')
  })

  it('includes appointment details only when present', () => {
    const fields = buildEventCardFields(
      {
        ...base,
        type: 'appointment',
        title: 'Dentist',
        location: null,
        appointmentDetails: { providerName: 'Dr. Lee', visitType: 'Cleaning' },
      },
      names,
    )
    expect(fields.some((field) => field.key === 'appointment')).toBe(true)
    expect(fields.find((field) => field.key === 'appointment')?.text).toContain('Dr. Lee')
  })

  it('omits empty optional fields', () => {
    const fields = buildEventCardFields(
      {
        ...base,
        location: null,
        assignedMemberId: null,
        attendeeNames: [],
        notes: '',
      },
      names,
    )
    const keys = fields.map((field) => field.key)
    expect(keys).not.toContain('location')
    expect(keys).not.toContain('responsible')
    expect(keys).not.toContain('attendees')
    expect(keys).not.toContain('notes')
  })
})

describe('packEventCardFields', () => {
  it('packs a non-overlapping prefix that fits the card height', () => {
    const fields = buildEventCardFields(base, names)
    const short = packEventCardFields(fields, 40)
    expect(short.length).toBeGreaterThanOrEqual(1)
    expect(short.length).toBeLessThan(fields.length)

    const tall = packEventCardFields(fields, 200)
    expect(tall.length).toBe(fields.length)
  })

  it('never duplicates field keys', () => {
    const fields = buildEventCardFields(base, names)
    const packed = packEventCardFields(fields, 120)
    const keys = packed.map((field) => field.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
