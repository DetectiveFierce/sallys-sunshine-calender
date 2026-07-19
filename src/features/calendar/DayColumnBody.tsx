import type { CalendarEvent } from '@/features/events/event'
import {
  daytimeZoneLayouts,
  getZonedParts,
  layoutEventsForDay,
  zonedDateTimeToUtc,
} from '@/shared/dates'
import { EventCard } from './EventCard'
import { DAY_HEIGHT_PX, formatHourLabel, HOUR_HEIGHT_PX } from './timelineLayout'
import styles from './DayColumnBody.module.css'

export type DayColumnBodyProps = {
  dayStart: Date
  dayEnd: Date
  events: CalendarEvent[]
  memberNames: Map<string, string>
  onSelectEvent: (eventId: string) => void
  onSelectSlot?: ((start: Date) => void) | undefined
  /** Used for accessible slot labels (e.g. "Monday"). */
  dayLabel?: string | undefined
}

/**
 * One day's event track: zones, clickable hour slots, and positioned event cards.
 * Does not scroll — parent grid owns the single shared scrollbar.
 */
export function DayColumnBody({
  dayStart,
  dayEnd,
  events,
  memberNames,
  onSelectEvent,
  onSelectSlot,
  dayLabel,
}: DayColumnBodyProps) {
  const positioned = layoutEventsForDay(
    events.map((event) => ({ id: event.id, startAt: event.startAt, endAt: event.endAt })),
    dayStart,
    dayEnd,
  )
  const byId = new Map(events.map((event) => [event.id, event]))
  const zones = daytimeZoneLayouts()

  return (
    <div className={styles.track} style={{ height: DAY_HEIGHT_PX }}>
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

      {Array.from({ length: 24 }, (_, hour) => (
        <button
          key={hour}
          type="button"
          className={styles.slot}
          style={{ top: hour * HOUR_HEIGHT_PX, height: HOUR_HEIGHT_PX }}
          aria-label={
            dayLabel
              ? `Add event ${dayLabel} at ${formatHourLabel(hour)}`
              : `Add event at ${formatHourLabel(hour)}`
          }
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
              cardHeightPx={item.heightFraction * DAY_HEIGHT_PX}
              onSelect={onSelectEvent}
            />
          </div>
        )
      })}
    </div>
  )
}
