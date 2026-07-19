import { describe, expect, it } from 'vitest'
import { zodResolver } from '@hookform/resolvers/zod'
import { zonedDateTimeToUtc } from '@/shared/dates'
import { resolveEventTitle } from './event'
import { eventFormSchema } from './eventSchema'

const values = {
  type: 'visit' as const,
  title: '',
  location: "Sally's House",
  startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
  endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
  assignedMemberId: null,
  attendeeNames: [] as string[],
  providerName: '',
  visitType: '',
  cookingNames: [] as string[],
  cleaningNames: [] as string[],
  cookingDish: '',
  notes: '',
}

describe('empty title through resolver', () => {
  it('accepts empty string via schema', () => {
    const parsed = eventFormSchema.safeParse(values)
    expect(parsed.success).toBe(true)
  })

  it('accepts empty string via zodResolver', async () => {
    const resolver = zodResolver(eventFormSchema)
    const result = await resolver(values, undefined, {
      criteriaMode: 'all',
      fields: {},
      shouldUseNativeValidation: false,
    })
    expect(result.errors).toEqual({})
    expect(result.values).toMatchObject({ title: '' })
  })

  it('fills the event type label when title is blank', () => {
    expect(resolveEventTitle('', 'visit')).toBe('Visiting')
    expect(resolveEventTitle('  ', 'outing')).toBe('Outing')
  })
})
