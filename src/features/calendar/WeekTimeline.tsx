import { useEffect, useRef } from 'react'
import { HOURS_IN_DAY } from '@/config/calendar'
import type { CalendarEvent } from '@/features/events/event'
import type { DayRange } from '@/shared/dates'
import { formatZonedDayHeading, initialScrollOffsetPx } from '@/shared/dates'
import { DayColumnBody } from './DayColumnBody'
import { DAY_HEIGHT_PX, formatHourLabel, HOUR_HEIGHT_PX } from './timelineLayout'
import styles from './WeekTimeline.module.css'

export type WeekTimelineProps = {
  days: DayRange[]
  events: CalendarEvent[]
  memberNames: Map<string, string>
  onSelectEvent: (eventId: string) => void
  onSelectSlot?: (start: Date) => void
}

/**
 * Desktop week grid with one shared vertical scrollbar for all days.
 * Day headers stay sticky; the body scrolls so 9:00 a.m. starts at the top.
 */
export function WeekTimeline({
  days,
  events,
  memberNames,
  onSelectEvent,
  onSelectSlot,
}: WeekTimelineProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const weekKey = days.map((d) => d.dateKey).join('|')

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) {
      return
    }
    scroller.scrollTop = initialScrollOffsetPx(DAY_HEIGHT_PX)
  }, [weekKey])

  return (
    <div className={styles.root} data-testid="desktop-week-view">
      <div
        className={styles.headerRow}
        style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div className={styles.headerGutter} aria-hidden="true" />
        {days.map((d) => (
          <h2 key={d.dateKey} className={styles.dayHeader}>
            {formatZonedDayHeading(d.start)}
          </h2>
        ))}
      </div>

      <div className={styles.scroller} ref={scrollerRef}>
        <div
          className={styles.body}
          style={{
            height: DAY_HEIGHT_PX,
            gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))`,
          }}
        >
          <div className={styles.hours} aria-hidden="true">
            {Array.from({ length: HOURS_IN_DAY }, (_, hour) => (
              <div key={hour} className={styles.hourRow} style={{ height: HOUR_HEIGHT_PX }}>
                <span className={styles.hourLabel}>{formatHourLabel(hour)}</span>
              </div>
            ))}
          </div>

          {days.map((d) => (
            <DayColumnBody
              key={d.dateKey}
              dayStart={d.start}
              dayEnd={d.end}
              dayLabel={formatZonedDayHeading(d.start)}
              events={events.filter((event) => event.startAt < d.end && event.endAt > d.start)}
              memberNames={memberNames}
              onSelectEvent={onSelectEvent}
              onSelectSlot={onSelectSlot}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
