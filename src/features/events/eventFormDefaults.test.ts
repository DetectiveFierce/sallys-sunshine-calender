import { describe, expect, it } from 'vitest'
import { formatZonedDateKey, getZonedParts, zonedDateTimeToUtc } from '@/shared/dates'
import { DEFAULT_VISIT_LOCATION } from './event'
import { defaultFormValues } from './eventFormDefaults'

describe('defaultFormValues', () => {
  it('defaults to Visiting at Sally\'s House', () => {
    const values = defaultFormValues({
      startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
    })
    expect(values.type).toBe('visit')
    expect(values.location).toBe(DEFAULT_VISIT_LOCATION)
  })

  it('keeps the default end on the same calendar day', () => {
    const startAt = zonedDateTimeToUtc(2026, 4, 15, 14, 30, 0)
    const values = defaultFormValues({ startAt })
    expect(formatZonedDateKey(values.startAt)).toBe(formatZonedDateKey(values.endAt))
    expect(getZonedParts(values.endAt).hour).toBe(15)
    expect(getZonedParts(values.endAt).minute).toBe(30)
  })

  it('clamps late-evening defaults to the same day when possible', () => {
    const startAt = zonedDateTimeToUtc(2026, 4, 15, 23, 0, 0)
    const values = defaultFormValues({ startAt })
    expect(formatZonedDateKey(values.startAt)).toBe('2026-04-15')
    expect(formatZonedDateKey(values.endAt)).toBe('2026-04-15')
    expect(getZonedParts(values.endAt).hour).toBe(23)
    expect(getZonedParts(values.endAt).minute).toBe(15)
  })
})
