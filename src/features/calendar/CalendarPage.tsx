import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import { useAuth } from '@/features/auth/useAuth'
import {
  buildCopyToNextSundayValues,
  buildDuplicateFormValues,
  cancelCoverageRequest,
  claimCoverage,
  claimUnassignedEvent,
  createEvent,
  getEventById,
  requestCoverage,
  softCancelEvent,
  updateEvent,
} from '@/features/events/eventRepository'
import type { CalendarEvent } from '@/features/events/event'
import { EventDetails } from '@/features/events/EventDetails'
import { EventForm } from '@/features/events/EventForm'
import { defaultFormValues } from '@/features/events/eventFormDefaults'
import type { EventFormValues } from '@/features/events/eventSchema'
import { samePersonOverlapWarning } from '@/features/events/overlapWarning'
import { memberNameMap, useActiveMembers } from '@/features/members/useActiveMembers'
import { Button, EmptyState, ErrorState, LoadingState, Sheet } from '@/shared/components'
import {
  formatInAppZone,
  formatZonedDayHeading,
  getDayRange,
  getWeekRange,
  shiftDayRange,
  shiftWeekRange,
} from '@/shared/dates'
import { getFirebaseClient } from '@/shared/firebase/config'
import { classNames } from '@/shared/styles/classNames'
import { CoverageBanner } from './CoverageBanner'
import { DayTimeline } from './DayTimeline'
import { resolveSelectedEvent } from './resolveSelectedEvent'
import { useCalendarEvents, useOpenCoverageEvents } from './useCalendarEvents'
import styles from './CalendarPage.module.css'

type EditorMode =
  | { kind: 'closed' }
  | { kind: 'create'; defaults: EventFormValues }
  | { kind: 'edit'; event: CalendarEvent }

type DetailMode =
  | { kind: 'closed' }
  | { kind: 'open'; eventId: string; message?: string | null }

export function CalendarPage() {
  const { member } = useAuth()
  const { members } = useActiveMembers()
  const names = useMemo(() => memberNameMap(members), [members])

  const [anchor, setAnchor] = useState(() => new Date())
  const week = useMemo(() => getWeekRange(anchor), [anchor])
  const day = useMemo(() => getDayRange(anchor), [anchor])

  const { events, loading, error } = useCalendarEvents(week.start, week.end)
  const { events: openCoverage } = useOpenCoverageEvents()

  const [editor, setEditor] = useState<EditorMode>({ kind: 'closed' })
  const [detail, setDetail] = useState<DetailMode>({ kind: 'closed' })
  const [fetchedDetail, setFetchedDetail] = useState<CalendarEvent | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const selectedFromLists =
    detail.kind === 'open'
      ? resolveSelectedEvent(detail.eventId, events, openCoverage)
      : null

  const selectedEvent =
    selectedFromLists ??
    (detail.kind === 'open' && fetchedDetail?.id === detail.eventId ? fetchedDetail : null)

  // Fetch by id only when the event is outside the week query and not in open coverage.
  useEffect(() => {
    if (detail.kind !== 'open' || selectedFromLists) {
      return
    }

    const eventId = detail.eventId
    let cancelled = false
    const { db } = getFirebaseClient()
    void getEventById(db, eventId).then((event) => {
      if (!cancelled) {
        setFetchedDetail(event)
      }
    })

    return () => {
      cancelled = true
    }
  }, [detail, selectedFromLists])

  const overlapCandidates = useMemo(
    () =>
      events.map((event) => ({
        id: event.id,
        startAt: event.startAt,
        endAt: event.endAt,
        assignedMemberId: event.assignedMemberId,
      })),
    [events],
  )

  if (!member) {
    return null
  }

  async function withBusy(action: () => Promise<void>) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSave(values: EventFormValues) {
    const { db } = getFirebaseClient()
    const actorId = member!.id
    const excludeEventId = editor.kind === 'edit' ? editor.event.id : undefined
    const warning = samePersonOverlapWarning(
      overlapCandidates,
      {
        id: excludeEventId ?? 'draft',
        startAt: values.startAt,
        endAt: values.endAt,
        assignedMemberId: values.assignedMemberId,
      },
      { excludeEventId },
    )

    setBusy(true)
    setActionError(null)
    try {
      if (editor.kind === 'edit') {
        await updateEvent(db, editor.event.id, values, actorId, editor.event)
        setEditor({ kind: 'closed' })
        setDetail({
          kind: 'open',
          eventId: editor.event.id,
          message: warning,
        })
      } else {
        const id = await createEvent(db, values, actorId)
        setEditor({ kind: 'closed' })
        setDetail({
          kind: 'open',
          eventId: id,
          message: warning,
        })
      }
    } catch (err) {
      // Keep the form open so the user can fix and retry; preserve overlap context if present.
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not save the event. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Shared calendar"
        description="Family schedule in America/Chicago. Notes stay off the calendar cards."
        actions={
          <Button
            type="button"
            onClick={() =>
              setEditor({
                kind: 'create',
                defaults: defaultFormValues({ assignedMemberId: member.id }),
              })
            }
          >
            Add event
          </Button>
        }
      />

      <CoverageBanner
        events={openCoverage}
        memberNames={names}
        currentMemberId={member.id}
        onOpenEvent={(eventId) => setDetail({ kind: 'open', eventId })}
        onClaim={(eventId) =>
          void withBusy(async () => {
            const { db } = getFirebaseClient()
            try {
              await claimCoverage(db, eventId, member.id)
              setDetail({ kind: 'open', eventId, message: 'You are covering this event.' })
            } catch (err) {
              setDetail({
                kind: 'open',
                eventId,
                message:
                  err instanceof Error
                    ? err.message
                    : 'Someone already claimed this request. The event was refreshed.',
              })
            }
          })
        }
      />

      <div className={styles.toolbar}>
        <div className={styles.nav}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setAnchor(shiftWeekRange(week, -1).start)}
          >
            Previous week
          </Button>
          <Button type="button" variant="secondary" onClick={() => setAnchor(new Date())}>
            Today
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setAnchor(shiftWeekRange(week, 1).start)}
          >
            Next week
          </Button>
          <p className={styles.rangeLabel}>{week.label}</p>
        </div>
      </div>

      {loading ? <LoadingState message="Loading calendar…" /> : null}
      {error ? (
        <ErrorState
          title="Could not load events"
          message={error}
          actions={
            <Button type="button" onClick={() => setAnchor(new Date())}>
              Retry
            </Button>
          }
        />
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <EmptyState
          title="No events this week"
          message="Add a visit, outing, appointment, or Sunday dinner to get started."
          actions={
            <Button
              type="button"
              onClick={() =>
                setEditor({
                  kind: 'create',
                  defaults: defaultFormValues({ assignedMemberId: member.id }),
                })
              }
            >
              Add event
            </Button>
          }
        />
      ) : null}

      {!loading && !error ? (
        <>
          <div className={styles.day} data-testid="mobile-day-view">
            <div className={styles.mobileNav}>
              {week.days.map((d) => (
                <button
                  key={d.dateKey}
                  type="button"
                  className={classNames(
                    styles.mobileDayBtn,
                    d.dateKey === day.dateKey && styles.mobileDayBtnActive,
                  )}
                  onClick={() => setAnchor(d.start)}
                >
                  {formatInAppZone(d.start, 'EEE d')}
                </button>
              ))}
            </div>
            <div className={styles.nav} style={{ marginBottom: '0.75rem' }}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setAnchor(shiftDayRange(day, -1).start)}
              >
                Previous day
              </Button>
              <Button type="button" variant="secondary" onClick={() => setAnchor(new Date())}>
                Today
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setAnchor(shiftDayRange(day, 1).start)}
              >
                Next day
              </Button>
              <p className={styles.rangeLabel}>{formatZonedDayHeading(day.start)}</p>
            </div>
            <DayTimeline
              dayStart={day.start}
              dayEnd={day.end}
              events={events.filter((event) => event.startAt < day.end && event.endAt > day.start)}
              memberNames={names}
              onSelectEvent={(eventId) => setDetail({ kind: 'open', eventId })}
              onSelectSlot={(start) =>
                setEditor({
                  kind: 'create',
                  defaults: defaultFormValues({ startAt: start, assignedMemberId: member.id }),
                })
              }
            />
          </div>

          <div className={styles.week} data-testid="desktop-week-view">
            {week.days.map((d) => (
              <div key={d.dateKey} className={styles.dayColumn}>
                <h2 className={styles.dayHeader}>{formatZonedDayHeading(d.start)}</h2>
                <DayTimeline
                  dayStart={d.start}
                  dayEnd={d.end}
                  events={events.filter((event) => event.startAt < d.end && event.endAt > d.start)}
                  memberNames={names}
                  onSelectEvent={(eventId) => setDetail({ kind: 'open', eventId })}
                  onSelectSlot={(start) =>
                    setEditor({
                      kind: 'create',
                      defaults: defaultFormValues({ startAt: start, assignedMemberId: member.id }),
                    })
                  }
                  scrollOnMount={d.dateKey === day.dateKey}
                />
              </div>
            ))}
          </div>
        </>
      ) : null}

      {editor.kind !== 'closed' ? (
        <Sheet
          open
          title={editor.kind === 'edit' ? 'Edit event' : 'Add event'}
          onClose={() => setEditor({ kind: 'closed' })}
        >
          <EventForm
            key={editor.kind === 'edit' ? editor.event.id : 'create'}
            defaultValues={
              editor.kind === 'create' ? editor.defaults : buildDuplicateFormValues(editor.event)
            }
            members={members}
            submitLabel={editor.kind === 'edit' ? 'Save changes' : 'Create event'}
            overlapCandidates={overlapCandidates}
            excludeEventId={editor.kind === 'edit' ? editor.event.id : undefined}
            onCancel={() => setEditor({ kind: 'closed' })}
            onSubmit={handleSave}
          />
          {actionError ? (
            <p role="status" data-testid="save-error">
              {actionError}
            </p>
          ) : null}
        </Sheet>
      ) : null}

      {detail.kind === 'open' && selectedEvent ? (
        <Sheet
          open
          title={selectedEvent.title || 'Event details'}
          onClose={() => setDetail({ kind: 'closed' })}
        >
          <EventDetails
            event={selectedEvent}
            members={members}
            currentMemberId={member.id}
            isAdmin={member.role === 'admin'}
            busy={busy}
            message={detail.message ?? null}
            onClose={() => setDetail({ kind: 'closed' })}
            onEdit={() => {
              setDetail({ kind: 'closed' })
              setEditor({ kind: 'edit', event: selectedEvent })
            }}
            onCancelEvent={() => {
              if (!window.confirm('Cancel this event? It will leave the calendar.')) {
                return
              }
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await softCancelEvent(db, selectedEvent.id, member.id)
                setDetail({ kind: 'closed' })
              })
            }}
            onRequestCoverage={() => {
              const messageText = window.prompt('Optional message for the family:', '') ?? ''
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await requestCoverage(db, selectedEvent.id, member.id, messageText)
                setDetail({ kind: 'open', eventId: selectedEvent.id })
              })
            }}
            onCancelCoverage={() =>
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await cancelCoverageRequest(db, selectedEvent.id, member.id)
              })
            }
            onClaimCoverage={() =>
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                try {
                  await claimCoverage(db, selectedEvent.id, member.id)
                  setDetail({
                    kind: 'open',
                    eventId: selectedEvent.id,
                    message: 'You are covering this event.',
                  })
                } catch (err) {
                  setDetail({
                    kind: 'open',
                    eventId: selectedEvent.id,
                    message:
                      err instanceof Error
                        ? err.message
                        : 'Someone already claimed this request.',
                  })
                }
              })
            }
            onClaimUnassigned={() =>
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await claimUnassignedEvent(db, selectedEvent.id, member.id)
              })
            }
            onDuplicate={() => {
              setDetail({ kind: 'closed' })
              setEditor({
                kind: 'create',
                defaults: buildDuplicateFormValues(selectedEvent),
              })
            }}
            onCopyNextSunday={() => {
              setDetail({ kind: 'closed' })
              setEditor({
                kind: 'create',
                defaults: buildCopyToNextSundayValues(selectedEvent),
              })
            }}
          />
        </Sheet>
      ) : null}
    </div>
  )
}
