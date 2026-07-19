import { useEffect, useRef } from 'react'
import { HOURS_IN_DAY } from '@/config/calendar'
import type { CalendarEvent } from '@/features/events/event'
import {
  daytimeZoneLayouts,
  getZonedParts,
  initialScrollOffsetPx,
  layoutEventsForDay,
  zonedDateTimeToUtc,
} from '@/shared/dates'
import { EventCard } from './EventCard'
import styles from './DayTimeline.module.css'

const HOUR_HEIGHT_PX = 56
const DAY_HEIGHT_PX = HOURS_IN_DAY * HOUR_HEIGHT_PX

export type DayTimelineProps = {
  dayStart: Date
  dayEnd: Date
  events: CalendarEvent[]
  memberNames: Map<string, string>
  onSelectEvent: (eventId: string) => void
  onSelectSlot?: (start: Date) => void
  scrollOnMount?: boolean
}

export function DayTimeline({
  dayStart,
  dayEnd,
  events,
  memberNames,
  onSelectEvent,
  onSelectSlot,
  scrollOnMount = true,
}: DayTimelineProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const positioned = layoutEventsForDay(
    events.map((event) => ({ id: event.id, startAt: event.startAt, endAt: event.endAt })),
    dayStart,
    dayEnd,
  )
  const byId = new Map(events.map((event) => [event.id, event]))
  const zones = daytimeZoneLayouts()

  const dayStartMs = dayStart.getTime()
  useEffect(() => {
    if (!scrollOnMount || !scrollerRef.current) {
      return
    }
    scrollerRef.current.scrollTop = initialScrollOffsetPx(DAY_HEIGHT_PX)
  }, [scrollOnMount, dayStartMs])

  return (
    <div className={styles.scroller} ref={scrollerRef}>
      <div className={styles.grid} style={{ height: DAY_HEIGHT_PX }}>
        <div className={styles.hours} aria-hidden="true">
          {Array.from({ length: HOURS_IN_DAY }, (_, hour) => (
            <div key={hour} className={styles.hourRow} style={{ height: HOUR_HEIGHT_PX }}>
              <span className={styles.hourLabel}>{formatHourLabel(hour)}</span>
            </div>
          ))}
        </div>

        <div className={styles.track}>
          {zones.map((zone) => (
            <div
              key={zone.id}
              className={styles.zone}
              style={{
                top: `${zone.topFraction * 100}%`,
                height: `${zone.heightFraction * 100}%`,
              }}
              data-zone={zone.id}
              aria-hidden="true"
            />
          ))}

          {Array.from({ length: HOURS_IN_DAY }, (_, hour) => (
            <button
              key={hour}
              type="button"
              className={styles.slot}
              style={{ top: hour * HOUR_HEIGHT_PX, height: HOUR_HEIGHT_PX }}
              aria-label={`Add event at ${formatHourLabel(hour)}`}
              onClick={() => {
                if (!onSelectSlot) {
                  return
                }
                const parts = getZonedParts(dayStart)
                const start = zonedDateTimeToUtc(parts.year, parts.month, parts.day, hour, 0, 0)
                onSelectSlot(start)
              }}
            />
          ))}

          {positioned.map((item) => {
            const event = byId.get(item.id)
            if (!event) {
              return null
            }
            const width = 100 / item.columnCount
            const left = item.column * width
            return (
              <div
                key={item.id}
                className={styles.eventWrap}
                style={{
                  top: `${item.topFraction * 100}%`,
                  height: `${item.heightFraction * 100}%`,
                  left: `${left}%`,
                  width: `${width}%`,
                }}
              >
                <EventCard
                  event={event}
                  memberNames={memberNames}
                  onSelect={onSelectEvent}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function formatHourLabel(hour: number): string {
  if (hour === 0) {
    return '12 a.m.'
  }
  if (hour === 12) {
    return '12 p.m.'
  }
  if (hour < 12) {
    return `${hour} a.m.`
  }
  return `${hour - 12} p.m.`
}
