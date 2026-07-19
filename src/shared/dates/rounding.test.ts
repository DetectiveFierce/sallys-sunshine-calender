import { describe, expect, it } from 'vitest'
import {
  isAlignedToIncrement,
  roundInstantToIncrement,
  roundMinutesToIncrement,
} from './rounding'
import { getZonedParts, zonedDateTimeToUtc } from './timezone'

describe('15-minute rounding', () => {
  it('rounds minutes to the nearest increment', () => {
    expect(roundMinutesToIncrement(0)).toBe(0)
    expect(roundMinutesToIncrement(7)).toBe(0)
    expect(roundMinutesToIncrement(8)).toBe(15)
    expect(roundMinutesToIncrement(22)).toBe(15)
    expect(roundMinutesToIncrement(23)).toBe(30)
    expect(roundMinutesToIncrement(52)).toBe(45)
    expect(roundMinutesToIncrement(53)).toBe(60)
  })

  it('snaps instants in the application timezone', () => {
    const odd = zonedDateTimeToUtc(2026, 5, 1, 9, 7, 0)
    const rounded = roundInstantToIncrement(odd)
    const parts = getZonedParts(rounded)
    expect(parts).toMatchObject({ hour: 9, minute: 0 })
    expect(isAlignedToIncrement(rounded)).toBe(true)
  })

  it('rolls hour when minutes round to 60', () => {
    const late = zonedDateTimeToUtc(2026, 5, 1, 9, 53, 0)
    const rounded = roundInstantToIncrement(late)
    const parts = getZonedParts(rounded)
    expect(parts).toMatchObject({ hour: 10, minute: 0 })
  })
})
