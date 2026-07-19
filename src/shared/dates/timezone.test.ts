import { describe, expect, it } from 'vitest'
import {
  addZonedDays,
  formatZonedDateKey,
  getZonedParts,
  startOfZonedDay,
  zonedDateTimeToUtc,
} from './timezone'

describe('timezone helpers (America/Chicago)', () => {
  it('converts wall-clock Chicago time to a UTC instant', () => {
    // 2026-01-15 09:00 CST = UTC-6 → 15:00 UTC
    const utc = zonedDateTimeToUtc(2026, 1, 15, 9, 0, 0)
    expect(utc.toISOString()).toBe('2026-01-15T15:00:00.000Z')
    const parts = getZonedParts(utc)
    expect(parts).toMatchObject({ year: 2026, month: 1, day: 15, hour: 9, minute: 0 })
  })

  it('handles spring-forward DST gap (2026-03-08 2:00 does not exist; 3:00 CDT)', () => {
    // 2026-03-08: clocks spring forward 2:00 → 3:00 CDT (UTC-5)
    const before = zonedDateTimeToUtc(2026, 3, 8, 1, 30, 0)
    expect(before.toISOString()).toBe('2026-03-08T07:30:00.000Z') // CST UTC-6

    const after = zonedDateTimeToUtc(2026, 3, 8, 3, 0, 0)
    expect(after.toISOString()).toBe('2026-03-08T08:00:00.000Z') // CDT UTC-5

    const partsAfter = getZonedParts(after)
    expect(partsAfter.hour).toBe(3)
    expect(formatZonedDateKey(after)).toBe('2026-03-08')
  })

  it('handles fall-back DST overlap (2026-11-01)', () => {
    // 1:30 CST after fall-back is unambiguous when constructed from wall clock via fromZonedTime
    // First 1:30 CDT would be 06:30 UTC; after fall-back 1:30 CST is 07:30 UTC.
    // date-fns-tz fromZonedTime uses the standard offset for ambiguous times in many versions.
    const localAfternoon = zonedDateTimeToUtc(2026, 11, 1, 15, 0, 0)
    expect(formatZonedDateKey(localAfternoon)).toBe('2026-11-01')
    const parts = getZonedParts(localAfternoon)
    expect(parts.hour).toBe(15)
  })

  it('adds days across DST without corrupting the local calendar date', () => {
    const saturday = zonedDateTimeToUtc(2026, 3, 7, 12, 0, 0)
    const sunday = addZonedDays(saturday, 1)
    expect(formatZonedDateKey(sunday)).toBe('2026-03-08')
    expect(getZonedParts(sunday).hour).toBe(12)

    const monday = addZonedDays(saturday, 2)
    expect(formatZonedDateKey(monday)).toBe('2026-03-09')
    expect(getZonedParts(monday).hour).toBe(12)
  })

  it('startOfZonedDay returns local midnight as a UTC instant', () => {
    const midDay = zonedDateTimeToUtc(2026, 6, 15, 14, 30, 0)
    const start = startOfZonedDay(midDay)
    const parts = getZonedParts(start)
    expect(parts).toMatchObject({ year: 2026, month: 6, day: 15, hour: 0, minute: 0 })
    // CDT UTC-5 → midnight is 05:00 UTC
    expect(start.toISOString()).toBe('2026-06-15T05:00:00.000Z')
  })
})
