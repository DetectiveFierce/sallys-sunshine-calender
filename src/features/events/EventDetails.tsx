import type { CalendarEvent } from './event'
import { displayEventTitle, eventTypeLabel } from './event'
import type { Member } from '@/features/members/member'
import { formatZonedDayHeading, formatZonedTime } from '@/shared/dates'
import { Button } from '@/shared/components'
import styles from './EventDetails.module.css'

export type EventDetailsProps = {
  event: CalendarEvent
  members: Member[]
  currentMemberId: string
  isAdmin: boolean
  onEdit: () => void
  onCancelEvent: () => void
  onRequestCoverage: () => void
  onCancelCoverage: () => void
  onClaimCoverage: () => void
  onClaimUnassigned: () => void
  onDuplicate: () => void
  onCopyNextSunday: () => void
  onClose: () => void
  busy?: boolean | undefined
  message?: string | null | undefined
}

export function EventDetails({
  event,
  members,
  currentMemberId,
  isAdmin,
  onEdit,
  onCancelEvent,
  onRequestCoverage,
  onCancelCoverage,
  onClaimCoverage,
  onClaimUnassigned,
  onDuplicate,
  onCopyNextSunday,
  onClose,
  busy = false,
  message,
}: EventDetailsProps) {
  const name = (id: string | null | undefined) =>
    id ? (members.find((member) => member.id === id)?.displayName ?? 'Family member') : 'Unassigned'

  const canEdit =
    isAdmin || event.createdBy === currentMemberId || event.assignedMemberId === currentMemberId
  const canRequestCoverage =
    event.status === 'active' &&
    event.assignedMemberId === currentMemberId &&
    event.coverage?.status !== 'needed'
  const canCancelCoverage =
    event.coverage?.status === 'needed' && event.coverage.originalMemberId === currentMemberId
  const canClaimCoverage =
    event.coverage?.status === 'needed' && event.coverage.originalMemberId !== currentMemberId
  const canClaimUnassigned = event.status === 'active' && !event.assignedMemberId

  return (
    <div className={styles.root}>
      <header className={styles.hero}>
        <p className={styles.type}>{eventTypeLabel(event.type)}</p>
        <h3 className={styles.title}>{displayEventTitle(event)}</h3>
        <p className={styles.when}>
          {formatZonedDayHeading(event.startAt)} · {formatZonedTime(event.startAt)} –{' '}
          {formatZonedTime(event.endAt)}
        </p>
      </header>

      <dl className={styles.list}>
        <div>
          <dt>Who is going</dt>
          <dd data-testid="event-attendees">
            {event.attendeeNames.length > 0 ? (
              <ul className={styles.attendeeList}>
                {event.attendeeNames.map((person) => (
                  <li key={person} className={styles.attendeeChip}>
                    {person}
                  </li>
                ))}
              </ul>
            ) : (
              <span className={styles.muted}>No one listed yet</span>
            )}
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

        {event.notes ? (
          <div>
            <dt>Notes</dt>
            <dd data-testid="event-notes">{event.notes}</dd>
          </div>
        ) : null}

        {event.coverage ? (
          <div>
            <dt>Coverage</dt>
            <dd>
              {event.coverage.status === 'needed'
                ? `Substitute needed (requested by ${name(event.coverage.originalMemberId)})`
                : `${name(event.coverage.replacementMemberId)} is covering for ${name(event.coverage.originalMemberId)}`}
              {event.coverage.message ? ` — “${event.coverage.message}”` : null}
            </dd>
          </div>
        ) : null}
      </dl>

      {message ? (
        <p className={styles.message} role="status">
          {message}
        </p>
      ) : null}

      <div className={styles.actions}>
        {canEdit ? (
          <Button type="button" onClick={onEdit} disabled={busy}>
            Edit
          </Button>
        ) : null}
        {canClaimUnassigned ? (
          <Button type="button" onClick={onClaimUnassigned} disabled={busy}>
            I can take this
          </Button>
        ) : null}
        {canRequestCoverage ? (
          <Button type="button" variant="secondary" onClick={onRequestCoverage} disabled={busy}>
            I can&apos;t make it — request a substitute
          </Button>
        ) : null}
        {canCancelCoverage ? (
          <Button type="button" variant="secondary" onClick={onCancelCoverage} disabled={busy}>
            Cancel substitute request
          </Button>
        ) : null}
        {canClaimCoverage ? (
          <Button type="button" onClick={onClaimCoverage} disabled={busy}>
            I can cover this
          </Button>
        ) : null}
        <Button type="button" variant="secondary" onClick={onDuplicate} disabled={busy}>
          Duplicate
        </Button>
        <Button type="button" variant="secondary" onClick={onCopyNextSunday} disabled={busy}>
          Copy to next Sunday
        </Button>
        {canEdit ? (
          <Button type="button" variant="danger" onClick={onCancelEvent} disabled={busy}>
            Cancel event
          </Button>
        ) : null}
        <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
          Close
        </Button>
      </div>
    </div>
  )
}
