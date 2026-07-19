import {
  coverageNeededLabel,
  displayEventTitle,
  eventTypeLabel,
  formatEventPeople,
  type CalendarEvent,
} from '@/features/events/event'
import { formatZonedTime } from '@/shared/dates'
import { classNames } from '@/shared/styles/classNames'
import { groupUpcomingEventsByDay } from './groupEventsByDay'
import styles from './EventListView.module.css'

export type EventListViewProps = {
  events: CalendarEvent[]
  memberNames: Map<string, string>
  /** Instant used as the "now" boundary for upcoming filtering. */
  fromInstant?: Date
  onSelectEvent: (eventId: string) => void
}

export function EventListView({
  events,
  memberNames,
  fromInstant = new Date(),
  onSelectEvent,
}: EventListViewProps) {
  const groups = groupUpcomingEventsByDay(events, fromInstant)

  if (groups.length === 0) {
    return null
  }

  return (
    <div className={styles.root} data-testid="event-list-view">
      {groups.map((group) => (
        <section key={group.dateKey} className={styles.daySection} aria-labelledby={`day-${group.dateKey}`}>
          <h2 id={`day-${group.dateKey}`} className={styles.dayHeading}>
            {group.heading}
          </h2>
          <ul className={styles.list}>
            {group.events.map((event) => (
              <li key={event.id}>
                <EventListItem
                  event={event}
                  memberNames={memberNames}
                  onSelect={onSelectEvent}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

type EventListItemProps = {
  event: CalendarEvent
  memberNames: Map<string, string>
  onSelect: (eventId: string) => void
}

function EventListItem({ event, memberNames, onSelect }: EventListItemProps) {
  const typeLabel = eventTypeLabel(event.type)
  const title = displayEventTitle(event)
  const people = formatEventPeople(event, memberNames, { emptyLabel: '' }) || null
  const dish =
    event.type === 'sunday_dinner' ? event.sundayDinnerDetails?.cookingDish.trim() || null : null
  const location = event.location?.trim()
  const neededLabel = coverageNeededLabel(event)
  const coverageCovered = event.coverage?.status === 'covered'
  const notes = event.notes.trim()
  const customTitle = event.title.trim()
  const showTypeSeparately = customTitle.length > 0 && customTitle !== typeLabel

  const ariaParts = [
    title,
    `${formatZonedTime(event.startAt)} to ${formatZonedTime(event.endAt)}`,
  ]
  if (people) {
    ariaParts.push(people)
  }
  if (dish) {
    ariaParts.push(dish)
  }
  if (neededLabel) {
    ariaParts.push(neededLabel)
  }

  return (
    <button
      type="button"
      className={classNames(styles.item, styles[`type_${event.type}`])}
      onClick={() => onSelect(event.id)}
      aria-label={ariaParts.join(', ')}
    >
      <div className={styles.timeCol}>
        <span className={styles.timeStart}>{formatZonedTime(event.startAt)}</span>
        <span className={styles.timeEnd}>{formatZonedTime(event.endAt)}</span>
      </div>
      <div className={styles.body}>
        {showTypeSeparately ? <span className={styles.type}>{typeLabel}</span> : null}
        <span className={styles.title}>{title}</span>
        {people || location ? (
          <span className={styles.meta}>
            {people}
            {people && location ? ' · ' : null}
            {location ? location : null}
          </span>
        ) : null}
        {dish ? <span className={styles.meta}>{dish}</span> : null}
        {event.type === 'appointment' && event.appointmentDetails ? (
          <span className={styles.meta}>
            {[event.appointmentDetails.providerName, event.appointmentDetails.visitType]
              .map((part) => part.trim())
              .filter(Boolean)
              .join(' · ')}
          </span>
        ) : null}
        {neededLabel ? <span className={styles.coverage}>{neededLabel}</span> : null}
        {coverageCovered && event.coverage ? (
          <span className={styles.coverageCovered}>
            Covered for {memberNames.get(event.coverage.originalMemberId) ?? 'family member'}
          </span>
        ) : null}
        {notes ? <span className={styles.notes}>{notes}</span> : null}
      </div>
    </button>
  )
}
