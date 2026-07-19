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
  sundayDinnerDetails: null,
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
  it('only includes defined fields and lists people once', () => {
    const fields = buildEventCardFields(base, names)
    const keys = fields.map((field) => field.key)
    expect(keys).toContain('title')
    expect(keys).toContain('time')
    expect(keys).toContain('people')
    expect(keys).toContain('location')
    expect(keys).toContain('notes')
    expect(keys).not.toContain('appointment')
    expect(keys).not.toContain('attendees')
    expect(keys).not.toContain('responsible')
    expect(fields.find((field) => field.key === 'people')?.text).toBe('Aidan, Jim, Pat')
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

  it('shows cooking, dish, and cleaning for sunday dinner', () => {
    const fields = buildEventCardFields(
      {
        ...base,
        type: 'sunday_dinner',
        title: '',
        attendeeNames: [],
        location: null,
        sundayDinnerDetails: {
          cookingNames: ['Aidan'],
          cleaningNames: ['Jim'],
          cookingDish: 'Pot roast',
        },
      },
      names,
    )
    expect(fields.find((field) => field.key === 'cooking')?.text).toBe('Cooking: Aidan')
    expect(fields.find((field) => field.key === 'cookingDish')?.text).toBe('Pot roast')
    expect(fields.find((field) => field.key === 'cleaning')?.text).toBe('Cleaning: Jim')
    expect(fields.map((field) => field.key)).not.toContain('people')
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
    expect(keys).not.toContain('people')
    expect(keys).not.toContain('notes')
  })

  it('shows substitute needed when no roster people are listed', () => {
    const fields = buildEventCardFields(
      {
        ...base,
        attendeeNames: [],
        assignedMemberId: 'm1',
        coverage: null,
      },
      names,
    )
    expect(fields.map((field) => field.key)).not.toContain('people')
    expect(fields.find((field) => field.key === 'coverage')?.text).toBe('Substitute needed')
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
