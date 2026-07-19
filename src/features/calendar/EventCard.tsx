import type { CSSProperties } from 'react'
import type { CalendarEvent } from '@/features/events/event'
import { displayEventTitle, eventTypeLabel } from '@/features/events/event'
import { formatZonedTime } from '@/shared/dates'
import { classNames } from '@/shared/styles/classNames'
import styles from './EventCard.module.css'

export type EventCardProps = {
  event: CalendarEvent
  memberNames: Map<string, string>
  style?: CSSProperties
  onSelect: (eventId: string) => void
}

export function EventCard({ event, memberNames, style, onSelect }: EventCardProps) {
  const assignee = event.assignedMemberId
    ? (memberNames.get(event.assignedMemberId) ?? 'Family member')
    : 'Unassigned'

  const coverageLabel =
    event.coverage?.status === 'needed'
      ? 'Substitute needed'
      : event.coverage?.status === 'covered'
        ? `Covered for ${memberNames.get(event.coverage.originalMemberId) ?? 'family member'}`
        : null

  return (
    <button
      type="button"
      className={classNames(styles.card, styles[`type_${event.type}`])}
      style={style}
      onClick={() => onSelect(event.id)}
      aria-label={`${displayEventTitle(event)}, ${formatZonedTime(event.startAt)} to ${formatZonedTime(event.endAt)}, ${assignee}${coverageLabel ? `, ${coverageLabel}` : ''}`}
    >
      <span className={styles.type}>{eventTypeLabel(event.type)}</span>
      <span className={styles.title}>{displayEventTitle(event)}</span>
      <span className={styles.time}>
        {formatZonedTime(event.startAt)} – {formatZonedTime(event.endAt)}
      </span>
      <span className={styles.assignee}>{assignee}</span>
      {event.type === 'appointment' && event.appointmentDetails ? (
        <span className={styles.provider}>{event.appointmentDetails.providerName}</span>
      ) : null}
      {coverageLabel ? (
        <span
          className={classNames(
            styles.coverage,
            event.coverage?.status === 'needed' ? styles.coverageNeeded : styles.coverageCovered,
          )}
        >
          {coverageLabel}
        </span>
      ) : null}
    </button>
  )
}
