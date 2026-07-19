import { describe, expect, it } from 'vitest'
import {
  dayRangeFromDateKey,
  getDayRange,
  getWeekRange,
  shiftDayRange,
  shiftWeekRange,
  startOfZonedWeek,
} from './ranges'
import { formatZonedDateKey, getZonedParts, zonedDateTimeToUtc } from './timezone'

describe('visible day and week ranges', () => {
  it('builds a day range covering local midnight to next midnight', () => {
    const instant = zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0)
    const range = getDayRange(instant)
    expect(range.dateKey).toBe('2026-04-15')
    expect(getZonedParts(range.start)).toMatchObject({ hour: 0, minute: 0, day: 15 })
    expect(formatZonedDateKey(range.end)).toBe('2026-04-16')
  })

  it('builds a Sunday-start week with seven days', () => {
    // Wednesday 2026-04-15
    const instant = zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0)
    const week = getWeekRange(instant)
    expect(week.days).toHaveLength(7)
    expect(formatZonedDateKey(week.start)).toBe('2026-04-12') // Sunday
    expect(formatZonedDateKey(week.days[0]!.start)).toBe('2026-04-12')
    expect(formatZonedDateKey(week.days[6]!.start)).toBe('2026-04-18')
    expect(formatZonedDateKey(week.end)).toBe('2026-04-19')
    expect(getZonedParts(startOfZonedWeek(instant)).day).toBe(12)
  })

  it('shifts day and week ranges without string slicing', () => {
    const day = dayRangeFromDateKey('2026-03-08')
    const next = shiftDayRange(day, 1)
    expect(next.dateKey).toBe('2026-03-09')

    const week = getWeekRange(day.start)
    const previous = shiftWeekRange(week, -1)
    expect(formatZonedDateKey(previous.start)).toBe('2026-03-01')
  })

  it('keeps week length across spring-forward DST', () => {
    const week = getWeekRange(zonedDateTimeToUtc(2026, 3, 8, 12, 0, 0))
    expect(week.days).toHaveLength(7)
    expect(formatZonedDateKey(week.start)).toBe('2026-03-08')
    // Duration is 7 local days; absolute ms is 7*24h - 1h for spring forward
    const ms = week.end.getTime() - week.start.getTime()
    expect(ms).toBe((7 * 24 - 1) * 60 * 60 * 1000)
  })
})
