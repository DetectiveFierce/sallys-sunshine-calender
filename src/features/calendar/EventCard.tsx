import { useCallback, useMemo, useState, type CSSProperties, type MouseEvent } from 'react'
import type { CalendarEvent } from '@/features/events/event'
import { classNames } from '@/shared/styles/classNames'
import { buildEventCardFields, packEventCardFields } from './eventCardFields'
import { EventHoverTooltip } from './EventHoverTooltip'
import styles from './EventCard.module.css'

/** @deprecated Prefer packEventCardFields; kept for existing tests. */
export const MIN_CARD_HEIGHT_FOR_NOTES_PX = 56

export type EventCardProps = {
  event: CalendarEvent
  memberNames: Map<string, string>
  style?: CSSProperties
  /** Rendered card height in pixels; controls how many field rows fit without overlapping. */
  cardHeightPx?: number
  onSelect: (eventId: string) => void
}

export function EventCard({
  event,
  memberNames,
  style,
  cardHeightPx = 0,
  onSelect,
}: EventCardProps) {
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)

  const visibleFields = useMemo(() => {
    const defined = buildEventCardFields(event, memberNames)
    return packEventCardFields(defined, cardHeightPx)
  }, [event, memberNames, cardHeightPx])

  const updateCursor = useCallback((eventLike: MouseEvent) => {
    setCursor({ x: eventLike.clientX, y: eventLike.clientY })
  }, [])

  const clearCursor = useCallback(() => {
    setCursor(null)
  }, [])

  const ariaLabel = visibleFields.map((field) => field.text).join(', ')

  return (
    <>
      <button
        type="button"
        className={classNames(styles.card, styles[`type_${event.type}`])}
        style={style}
        onClick={() => onSelect(event.id)}
        onMouseEnter={updateCursor}
        onMouseMove={updateCursor}
        onMouseLeave={clearCursor}
        aria-label={ariaLabel}
      >
        {visibleFields.map((field) => (
          <span
            key={field.key}
            className={classNames(styles.row, styles[`role_${field.role}`])}
            data-testid={field.testId}
          >
            {field.text}
          </span>
        ))}
      </button>
      {cursor ? (
        <EventHoverTooltip event={event} memberNames={memberNames} cursor={cursor} />
      ) : null}
    </>
  )
}
