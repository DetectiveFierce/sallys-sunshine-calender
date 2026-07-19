import { useState } from 'react'
import type { CalendarEvent } from './event'
import { coverageNeedKind, coverageNeededLabel, displayEventTitle, eventTypeLabel } from './event'
import type { Member } from '@/features/members/member'
import { formatZonedDayHeading, formatZonedTime } from '@/shared/dates'
import { Button, Field } from '@/shared/components'
import styles from './EventDetails.module.css'

export type EventDetailsProps = {
  event: CalendarEvent
  members: Member[]
  currentMemberId: string
  isAdmin: boolean
  onEdit: () => void
  onCancelEvent: () => void
  /** Optional note shared with the family when requesting a substitute. */
  onRequestCoverage: (message: string) => void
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
  const [requestingCoverage, setRequestingCoverage] = useState(false)
  const [coverageMessage, setCoverageMessage] = useState('')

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
  const needKind = coverageNeedKind(event)

  let coverageSummary: string | null = null
  if (needKind === 'substitute_request' && event.coverage) {
    coverageSummary = `Substitute needed (requested by ${name(event.coverage.originalMemberId)})${
      event.coverage.message ? ` — “${event.coverage.message}”` : ''
    }`
  } else if (needKind === 'no_people') {
    coverageSummary = `${coverageNeededLabel(event)} — no one is listed yet. Edit the event to add people.`
  } else if (event.coverage?.status === 'covered') {
    coverageSummary = `${name(event.coverage.replacementMemberId)} is covering for ${name(
      event.coverage.originalMemberId,
    )}${event.coverage.message ? ` — “${event.coverage.message}”` : ''}`
  }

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
        {event.type === 'sunday_dinner' ? (
          <>
            <div>
              <dt>Cooking</dt>
              <dd data-testid="event-cooking">
                {event.sundayDinnerDetails && event.sundayDinnerDetails.cookingNames.length > 0 ? (
                  <ul className={styles.attendeeList}>
                    {event.sundayDinnerDetails.cookingNames.map((person) => (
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
            {event.sundayDinnerDetails?.cookingDish.trim() ? (
              <div>
                <dt>What are you cooking?</dt>
                <dd data-testid="event-cooking-dish">{event.sundayDinnerDetails.cookingDish.trim()}</dd>
              </div>
            ) : null}
            <div>
              <dt>Cleaning</dt>
              <dd data-testid="event-cleaning">
                {event.sundayDinnerDetails && event.sundayDinnerDetails.cleaningNames.length > 0 ? (
                  <ul className={styles.attendeeList}>
                    {event.sundayDinnerDetails.cleaningNames.map((person) => (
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
          </>
        ) : (
          <div>
            <dt>People</dt>
            <dd data-testid="event-people">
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
        )}

        {event.location ? (
          <div>
            <dt>Location</dt>
            <dd>{event.location}</dd>
          </div>
        ) : null}

        {event.appointmentDetails ? (
          <>
            {event.appointmentDetails.providerName.trim() ? (
              <div>
                <dt>Provider</dt>
                <dd>{event.appointmentDetails.providerName}</dd>
              </div>
            ) : null}
            {event.appointmentDetails.visitType.trim() ? (
              <div>
                <dt>Visit type</dt>
                <dd>{event.appointmentDetails.visitType}</dd>
              </div>
            ) : null}
          </>
        ) : null}

        {event.notes ? (
          <div>
            <dt>Notes</dt>
            <dd data-testid="event-notes">{event.notes}</dd>
          </div>
        ) : null}

        {coverageSummary ? (
          <div>
            <dt>Coverage</dt>
            <dd data-testid="event-coverage">{coverageSummary}</dd>
          </div>
        ) : null}
      </dl>

      {message ? (
        <p className={styles.message} role="status">
          {message}
        </p>
      ) : null}

      {canRequestCoverage && requestingCoverage ? (
        <div className={styles.coverageRequest} data-testid="coverage-request-form">
          <Field
            as="textarea"
            label="Message for the family (optional)"
            rows={2}
            value={coverageMessage}
            onChange={(event) => setCoverageMessage(event.target.value)}
            disabled={busy}
            hint="Explain why you need a substitute if you want."
          />
          <div className={styles.coverageRequestActions}>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setRequestingCoverage(false)
                setCoverageMessage('')
              }}
            >
              Never mind
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                onRequestCoverage(coverageMessage)
                setRequestingCoverage(false)
                setCoverageMessage('')
              }}
            >
              {busy ? 'Sending…' : 'Send substitute request'}
            </Button>
          </div>
        </div>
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
        {canRequestCoverage && !requestingCoverage ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setRequestingCoverage(true)}
            disabled={busy}
          >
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
