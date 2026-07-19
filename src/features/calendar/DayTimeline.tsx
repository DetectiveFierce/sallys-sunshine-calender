import { useEffect, useRef } from 'react'
import { HOURS_IN_DAY } from '@/config/calendar'
import type { CalendarEvent } from '@/features/events/event'
import { initialScrollOffsetPx } from '@/shared/dates'
import { DayColumnBody } from './DayColumnBody'
import { DAY_HEIGHT_PX, formatHourLabel, HOUR_HEIGHT_PX } from './timelineLayout'
import styles from './DayTimeline.module.css'

export type DayTimelineProps = {
  dayStart: Date
  dayEnd: Date
  events: CalendarEvent[]
  memberNames: Map<string, string>
  onSelectEvent: (eventId: string) => void
  onSelectSlot?: (start: Date) => void
  scrollOnMount?: boolean
}

/**
 * Single-day timeline with its own scrollbar (mobile day view).
 * Defaults to scrolling so 9:00 a.m. is at the top.
 */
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
        <DayColumnBody
          dayStart={dayStart}
          dayEnd={dayEnd}
          events={events}
          memberNames={memberNames}
          onSelectEvent={onSelectEvent}
          onSelectSlot={onSelectSlot}
        />
      </div>
    </div>
  )
}
