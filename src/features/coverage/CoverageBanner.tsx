import type { CalendarEvent } from '@/features/events/event'
import { coverageNeedKind, displayEventTitle } from '@/features/events/event'
import { formatZonedDayHeading, formatZonedTime } from '@/shared/dates'
import { Button } from '@/shared/components'
import styles from './CoverageBanner.module.css'

export type CoverageBannerProps = {
  events: CalendarEvent[]
  memberNames: Map<string, string>
  currentMemberId: string
  onOpenEvent: (eventId: string) => void
  onClaim: (eventId: string) => void
  busy?: boolean | undefined
}

export function CoverageBanner({
  events,
  memberNames,
  currentMemberId,
  onOpenEvent,
  onClaim,
  busy = false,
}: CoverageBannerProps) {
  if (events.length === 0) {
    return null
  }

  return (
    <section className={styles.banner} aria-label="Needs coverage">
      <h2 className={styles.title}>Needs coverage</h2>
      <p className={styles.intro}>
        These events still need someone. Open details to add people, or claim an open substitute
        request.
      </p>
      <ul className={styles.list}>
        {events.map((event) => {
          const needKind = coverageNeedKind(event)
          const original =
            memberNames.get(event.coverage?.originalMemberId ?? '') ?? 'A family member'
          const isFormalRequest = needKind === 'substitute_request'
          const canClaim =
            isFormalRequest && event.coverage?.originalMemberId !== currentMemberId
          const isOwnRequest =
            isFormalRequest && event.coverage?.originalMemberId === currentMemberId

          const metaDetail = isFormalRequest
            ? `${original} needs a substitute${
                event.coverage?.message ? ` — “${event.coverage.message}”` : ''
              }`
            : 'No one is listed yet'

          return (
            <li key={event.id} className={styles.item}>
              <div>
                <p className={styles.eventTitle}>{displayEventTitle(event)}</p>
                <p className={styles.meta}>
                  {formatZonedDayHeading(event.startAt)} · {formatZonedTime(event.startAt)} –{' '}
                  {formatZonedTime(event.endAt)} · {metaDetail}
                </p>
              </div>
              <div className={styles.actions}>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => onOpenEvent(event.id)}
                >
                  Details
                </Button>
                {canClaim ? (
                  <Button type="button" disabled={busy} onClick={() => onClaim(event.id)}>
                    {busy ? 'Working…' : 'I can cover this'}
                  </Button>
                ) : null}
                {isOwnRequest ? <span className={styles.ownRequest}>Your request</span> : null}
                {needKind === 'no_people' ? (
                  <span className={styles.ownRequest}>Add people</span>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
