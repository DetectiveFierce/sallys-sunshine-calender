import { DAYTIME_ZONES, HOURS_IN_DAY, INITIAL_SCROLL_HOUR } from '@/config/calendar'
import { getZonedParts, type ZonedParts } from './timezone'

export type LayoutRect = {
  /** Top offset as a fraction of the full day height (0–1). */
  topFraction: number
  /** Height as a fraction of the full day height (0–1). */
  heightFraction: number
}

export type PositionedEvent = {
  id: string
  startAt: Date
  endAt: Date
  column: number
  columnCount: number
  topFraction: number
  heightFraction: number
}

export type TimedInterval = {
  id: string
  startAt: Date
  endAt: Date
}

const MINUTES_IN_DAY = HOURS_IN_DAY * 60

function minutesFromMidnight(parts: ZonedParts): number {
  return parts.hour * 60 + parts.minute + parts.second / 60
}

/**
 * Position an event within a day column based on local times in the app timezone.
 * Clamps to the day bounds of `dayStart` when the event spills outside.
 */
export function eventLayoutInDay(
  startAt: Date,
  endAt: Date,
  dayStart: Date,
  dayEnd: Date,
): LayoutRect {
  const clampedStart = startAt < dayStart ? dayStart : startAt
  const clampedEnd = endAt > dayEnd ? dayEnd : endAt
  if (clampedEnd <= clampedStart) {
    return { topFraction: 0, heightFraction: 0 }
  }

  const startParts = getZonedParts(clampedStart)
  const endParts = getZonedParts(clampedEnd)
  const startMinutes = minutesFromMidnight(startParts)
  let endMinutes = minutesFromMidnight(endParts)

  // Exclusive end at next midnight appears as 0:00 of next day.
  if (clampedEnd.getTime() === dayEnd.getTime()) {
    endMinutes = MINUTES_IN_DAY
  }

  const topFraction = startMinutes / MINUTES_IN_DAY
  const heightFraction = Math.max((endMinutes - startMinutes) / MINUTES_IN_DAY, 1 / MINUTES_IN_DAY)
  return { topFraction, heightFraction }
}

/** Pixel top offset for the initial scroll near 9:00 a.m. */
export function initialScrollOffsetPx(dayHeightPx: number): number {
  return (INITIAL_SCROLL_HOUR / HOURS_IN_DAY) * dayHeightPx
}

/** Fraction of day height for a visual zone. */
export function zoneLayout(startHour: number, endHour: number): LayoutRect {
  const topFraction = startHour / HOURS_IN_DAY
  const heightFraction = (endHour - startHour) / HOURS_IN_DAY
  return { topFraction, heightFraction }
}

export function daytimeZoneLayouts() {
  return DAYTIME_ZONES.map((zone) => ({
    ...zone,
    ...zoneLayout(zone.startHour, zone.endHour),
  }))
}

/**
 * Group overlapping intervals and assign side-by-side columns deterministically
 * by start time then id. First-fit column assignment.
 */
export function layoutOverlappingEvents(events: TimedInterval[]): PositionedEvent[] {
  if (events.length === 0) {
    return []
  }

  const sorted = [...events].sort((a, b) => {
    const startDiff = a.startAt.getTime() - b.startAt.getTime()
    if (startDiff !== 0) {
      return startDiff
    }
    return a.id.localeCompare(b.id)
  })

  type ClusterItem = TimedInterval & { column: number }
  const clusters: ClusterItem[][] = []
  let currentCluster: ClusterItem[] = []
  let clusterEnd = Number.NEGATIVE_INFINITY

  for (const event of sorted) {
    if (currentCluster.length > 0 && event.startAt.getTime() >= clusterEnd) {
      clusters.push(currentCluster)
      currentCluster = []
      clusterEnd = Number.NEGATIVE_INFINITY
    }

    const used = new Set(
      currentCluster
        .filter((other) => other.endAt.getTime() > event.startAt.getTime())
        .map((other) => other.column),
    )
    let column = 0
    while (used.has(column)) {
      column += 1
    }

    currentCluster.push({ ...event, column })
    clusterEnd = Math.max(clusterEnd, event.endAt.getTime())
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster)
  }

  const result: PositionedEvent[] = []
  for (const cluster of clusters) {
    const columnCount = Math.max(...cluster.map((item) => item.column)) + 1
    // Day bounds are not known here; fractions use absolute local times within each event's own day.
    // Callers that need day-clamped rects should pass pre-clamped intervals or use eventLayoutInDay.
    for (const item of cluster) {
      const dayStartParts = getZonedParts(item.startAt)
      const dayStartMinutes = 0
      const startMinutes = minutesFromMidnight(getZonedParts(item.startAt))
      const endParts = getZonedParts(item.endAt)
      let endMinutes = minutesFromMidnight(endParts)
      if (
        endParts.year !== dayStartParts.year ||
        endParts.month !== dayStartParts.month ||
        endParts.day !== dayStartParts.day
      ) {
        endMinutes = MINUTES_IN_DAY
      }
      const topFraction = (startMinutes - dayStartMinutes) / MINUTES_IN_DAY
      const heightFraction = Math.max(
        (endMinutes - startMinutes) / MINUTES_IN_DAY,
        1 / MINUTES_IN_DAY,
      )
      result.push({
        id: item.id,
        startAt: item.startAt,
        endAt: item.endAt,
        column: item.column,
        columnCount,
        topFraction,
        heightFraction,
      })
    }
  }

  return result.sort((a, b) => {
    const startDiff = a.startAt.getTime() - b.startAt.getTime()
    if (startDiff !== 0) {
      return startDiff
    }
    return a.id.localeCompare(b.id)
  })
}

/**
 * Layout events for a specific day, clamping to day bounds and computing overlap columns.
 */
export function layoutEventsForDay(
  events: TimedInterval[],
  dayStart: Date,
  dayEnd: Date,
): PositionedEvent[] {
  const intersecting = events
    .filter((event) => event.startAt < dayEnd && event.endAt > dayStart)
    .map((event) => ({
      id: event.id,
      startAt: event.startAt < dayStart ? dayStart : event.startAt,
      endAt: event.endAt > dayEnd ? dayEnd : event.endAt,
    }))

  const positioned = layoutOverlappingEvents(intersecting)
  return positioned.map((item) => {
    const rect = eventLayoutInDay(item.startAt, item.endAt, dayStart, dayEnd)
    return {
      ...item,
      topFraction: rect.topFraction,
      heightFraction: rect.heightFraction,
    }
  })
}

/** Detect same-person overlaps among intervals (warn-only helper). */
export function findOverlappingPairs(
  events: Array<TimedInterval & { assignedMemberId: string | null }>,
): Array<{ a: string; b: string }> {
  const pairs: Array<{ a: string; b: string }> = []
  const assigned = events.filter((event) => event.assignedMemberId)
  for (let i = 0; i < assigned.length; i += 1) {
    for (let j = i + 1; j < assigned.length; j += 1) {
      const a = assigned[i]
      const b = assigned[j]
      if (!a || !b) {
        continue
      }
      if (a.assignedMemberId !== b.assignedMemberId) {
        continue
      }
      if (a.startAt < b.endAt && b.startAt < a.endAt) {
        pairs.push({ a: a.id, b: b.id })
      }
    }
  }
  return pairs
}
