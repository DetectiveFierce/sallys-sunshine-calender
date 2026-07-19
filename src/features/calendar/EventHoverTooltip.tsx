import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CalendarEvent } from '@/features/events/event'
import { displayEventTitle, eventTypeLabel } from '@/features/events/event'
import { formatZonedDayHeading, formatZonedTime } from '@/shared/dates'
import { classNames } from '@/shared/styles/classNames'
import styles from './EventHoverTooltip.module.css'

const CURSOR_OFFSET_PX = 14
const VIEWPORT_PAD_PX = 8

export type EventHoverTooltipProps = {
  event: CalendarEvent
  memberNames: Map<string, string>
  /** Viewport coordinates of the cursor. */
  cursor: { x: number; y: number }
}

/**
 * Full event details floating near the cursor while hovering a calendar card.
 * Rendered in a portal so timeline overflow does not clip it.
 */
export function EventHoverTooltip({ event, memberNames, cursor }: EventHoverTooltipProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ left: cursor.x + CURSOR_OFFSET_PX, top: cursor.y + CURSOR_OFFSET_PX })

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) {
      return
    }
    const { width, height } = el.getBoundingClientRect()
    const maxLeft = window.innerWidth - width - VIEWPORT_PAD_PX
    const maxTop = window.innerHeight - height - VIEWPORT_PAD_PX

    let left = cursor.x + CURSOR_OFFSET_PX
    let top = cursor.y + CURSOR_OFFSET_PX

    if (left > maxLeft) {
      left = Math.max(VIEWPORT_PAD_PX, cursor.x - width - CURSOR_OFFSET_PX)
    }
    if (top > maxTop) {
      top = Math.max(VIEWPORT_PAD_PX, cursor.y - height - CURSOR_OFFSET_PX)
    }

    left = Math.min(Math.max(VIEWPORT_PAD_PX, left), Math.max(VIEWPORT_PAD_PX, maxLeft))
    top = Math.min(Math.max(VIEWPORT_PAD_PX, top), Math.max(VIEWPORT_PAD_PX, maxTop))

    setPosition({ left, top })
  }, [cursor.x, cursor.y, event.id])

  const coverageLabel =
    event.coverage?.status === 'needed'
      ? `Substitute needed (requested by ${
          memberNames.get(event.coverage.originalMemberId) ?? 'family member'
        })`
      : event.coverage?.status === 'covered'
        ? `${memberNames.get(event.coverage.replacementMemberId ?? '') ?? 'Family member'} covering for ${
            memberNames.get(event.coverage.originalMemberId) ?? 'family member'
          }`
        : null

  return createPortal(
    <div
      ref={rootRef}
      className={classNames(styles.tooltip, styles[`type_${event.type}`])}
      style={{ left: position.left, top: position.top }}
      role="tooltip"
      data-testid="event-hover-tooltip"
    >
      <p className={styles.type}>{eventTypeLabel(event.type)}</p>
      <p className={styles.title}>{displayEventTitle(event)}</p>
      <p className={styles.when}>
        {formatZonedDayHeading(event.startAt)} · {formatZonedTime(event.startAt)} –{' '}
        {formatZonedTime(event.endAt)}
      </p>

      <dl className={styles.list}>
        <div>
          <dt>Who is going</dt>
          <dd>
            {event.attendeeNames.length > 0 ? event.attendeeNames.join(', ') : 'No one listed yet'}
          </dd>
        </div>
        {event.location ? (
          <div>
            <dt>Location</dt>
            <dd>{event.location}</dd>
          </div>
        ) : null}
        {event.appointmentDetails ? (
          <>
            <div>
              <dt>Provider</dt>
              <dd>{event.appointmentDetails.providerName}</dd>
            </div>
            <div>
              <dt>Visit type</dt>
              <dd>{event.appointmentDetails.visitType}</dd>
            </div>
          </>
        ) : null}
        {event.notes.trim() ? (
          <div>
            <dt>Notes</dt>
            <dd className={styles.notes}>{event.notes.trim()}</dd>
          </div>
        ) : null}
        {coverageLabel ? (
          <div>
            <dt>Coverage</dt>
            <dd
              className={
                event.coverage?.status === 'needed' ? styles.coverageNeeded : styles.coverageCovered
              }
            >
              {coverageLabel}
              {event.coverage?.message ? ` — “${event.coverage.message}”` : null}
            </dd>
          </div>
        ) : null}
      </dl>
    </div>,
    document.body,
  )
}
