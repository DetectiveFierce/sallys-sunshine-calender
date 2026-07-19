import type { CalendarEvent } from '@/features/events/event'
import { displayEventTitle } from '@/features/events/event'
import { formatZonedDayHeading, formatZonedTime } from '@/shared/dates'
import { Button } from '@/shared/components'
import styles from './CoverageBanner.module.css'

export type CoverageBannerProps = {
  events: CalendarEvent[]
  memberNames: Map<string, string>
  currentMemberId: string
  onOpenEvent: (eventId: string) => void
  onClaim: (eventId: string) => void
}

export function CoverageBanner({
  events,
  memberNames,
  currentMemberId,
  onOpenEvent,
  onClaim,
}: CoverageBannerProps) {
  if (events.length === 0) {
    return null
  }

  return (
    <section className={styles.banner} aria-label="Needs coverage">
      <h2 className={styles.title}>Needs coverage</h2>
      <ul className={styles.list}>
        {events.map((event) => {
          const original =
            memberNames.get(event.coverage?.originalMemberId ?? '') ?? 'A family member'
          const canClaim = event.coverage?.originalMemberId !== currentMemberId
          return (
            <li key={event.id} className={styles.item}>
              <div>
                <p className={styles.eventTitle}>{displayEventTitle(event)}</p>
                <p className={styles.meta}>
                  {formatZonedDayHeading(event.startAt)} · {formatZonedTime(event.startAt)} –{' '}
                  {formatZonedTime(event.endAt)} · {original} needs a substitute
                </p>
              </div>
              <div className={styles.actions}>
                <Button type="button" variant="secondary" onClick={() => onOpenEvent(event.id)}>
                  Details
                </Button>
                {canClaim ? (
                  <Button type="button" onClick={() => onClaim(event.id)}>
                    I can cover this
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
