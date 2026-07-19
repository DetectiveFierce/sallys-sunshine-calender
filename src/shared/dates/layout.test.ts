import { describe, expect, it } from 'vitest'
import {
  daytimeZoneLayouts,
  eventLayoutInDay,
  findOverlappingPairs,
  initialScrollOffsetPx,
  layoutEventsForDay,
  layoutOverlappingEvents,
} from './layout'
import { getDayRange } from './ranges'
import { zonedDateTimeToUtc } from './timezone'

describe('calendar layout', () => {
  it('places a 9–10 a.m. event at the correct fractions of the day', () => {
    const day = getDayRange(zonedDateTimeToUtc(2026, 4, 15, 12, 0, 0))
    const start = zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0)
    const end = zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0)
    const rect = eventLayoutInDay(start, end, day.start, day.end)
    expect(rect.topFraction).toBeCloseTo(9 / 24, 5)
    expect(rect.heightFraction).toBeCloseTo(1 / 24, 5)
  })

  it('scrolls initially so 9:00 a.m. is at the top', () => {
    const dayHeight = 2400
    expect(initialScrollOffsetPx(dayHeight)).toBeCloseTo((9 / 24) * dayHeight, 5)
  })

  it('exposes three daytime visual zones with expected hours', () => {
    const zones = daytimeZoneLayouts()
    expect(zones).toHaveLength(3)
    expect(zones[0]).toMatchObject({ startHour: 9, endHour: 12 })
    expect(zones[1]).toMatchObject({ startHour: 12, endHour: 15 })
    expect(zones[2]).toMatchObject({ startHour: 15, endHour: 17 })
    expect(zones[0]!.topFraction).toBeCloseTo(9 / 24, 5)
  })

  it('assigns deterministic side-by-side columns for overlaps', () => {
    const a = {
      id: 'a',
      startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
    }
    const b = {
      id: 'b',
      startAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 12, 0, 0),
    }
    const c = {
      id: 'c',
      startAt: zonedDateTimeToUtc(2026, 4, 15, 14, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 15, 0, 0),
    }

    const layout = layoutOverlappingEvents([b, a, c])
    const byId = Object.fromEntries(layout.map((item) => [item.id, item]))
    expect(byId.a?.column).toBe(0)
    expect(byId.b?.column).toBe(1)
    expect(byId.a?.columnCount).toBe(2)
    expect(byId.b?.columnCount).toBe(2)
    expect(byId.c?.column).toBe(0)
    expect(byId.c?.columnCount).toBe(1)
  })

  it('layouts events for a day with overlap columns', () => {
    const day = getDayRange(zonedDateTimeToUtc(2026, 4, 15, 12, 0, 0))
    const events = [
      {
        id: 'a',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 30, 0),
      },
      {
        id: 'b',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 30, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
      },
    ]
    const layout = layoutEventsForDay(events, day.start, day.end)
    expect(layout).toHaveLength(2)
    expect(layout.every((item) => item.columnCount === 2)).toBe(true)
  })

  it('detects same-person overlaps for warnings', () => {
    const pairs = findOverlappingPairs([
      {
        id: '1',
        assignedMemberId: 'm1',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
      },
      {
        id: '2',
        assignedMemberId: 'm1',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 30, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
      },
      {
        id: '3',
        assignedMemberId: 'm2',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
      },
    ])
    expect(pairs).toEqual([{ a: '1', b: '2' }])
  })
})
