import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import { useAuth } from '@/features/auth/useAuth'
import { CoverageBanner } from '@/features/coverage/CoverageBanner'
import {
  cancelCoverageRequest,
  claimCoverage,
  requestCoverage,
} from '@/features/coverage/coverageRepository'
import { useOpenCoverageEvents } from '@/features/coverage/useOpenCoverageEvents'
import {
  buildCopyToNextSundayValues,
  buildDuplicateFormValues,
} from '@/features/events/eventActions'
import {
  claimUnassignedEvent,
  createEvent,
  getEventById,
  softCancelEvent,
  updateEvent,
} from '@/features/events/eventRepository'
import {
  displayEventTitle,
  eventNeedsCoverage,
  type CalendarEvent,
} from '@/features/events/event'
import { EventDetails } from '@/features/events/EventDetails'
import { EventForm } from '@/features/events/EventForm'
import { defaultFormValues } from '@/features/events/eventFormDefaults'
import type { EventFormValues } from '@/features/events/eventSchema'
import { samePersonOverlapWarning } from '@/features/events/overlapWarning'
import { memberNameMap, useActiveMembers } from '@/features/members/useActiveMembers'
import { Button, EmptyState, ErrorState, LoadingState, Sheet } from '@/shared/components'
import {
  addZonedDays,
  formatInAppZone,
  formatZonedDayHeading,
  getDayRange,
  getWeekRange,
  shiftDayRange,
  shiftWeekRange,
  startOfZonedDay,
} from '@/shared/dates'
import { getFirebaseClient } from '@/shared/firebase/config'
import { classNames } from '@/shared/styles/classNames'
import { DayTimeline } from './DayTimeline'
import { EventListView } from './EventListView'
import { resolveSelectedEvent } from './resolveSelectedEvent'
import { useCalendarEvents } from './useCalendarEvents'
import { WeekTimeline } from './WeekTimeline'
import styles from './CalendarPage.module.css'

/** How far ahead the list view loads upcoming events. */
const LIST_VIEW_DAYS_AHEAD = 28

type CalendarViewMode = 'calendar' | 'list'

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
  // Ensure the signed-in profile is always available for the responsible dropdown,
  // even while the active-members query is still loading.
  const formMembers = useMemo(() => {
    if (!member) {
      return members
    }
    if (members.some((item) => item.id === member.id)) {
      return members
    }
    return [member, ...members]
  }, [member, members])
  const names = useMemo(() => memberNameMap(formMembers), [formMembers])

  const [viewMode, setViewMode] = useState<CalendarViewMode>('calendar')
  const [anchor, setAnchor] = useState(() => new Date())
  const [listNow] = useState(() => new Date())
  const week = useMemo(() => getWeekRange(anchor), [anchor])
  const day = useMemo(() => getDayRange(anchor), [anchor])

  const listRange = useMemo(() => {
    const start = startOfZonedDay(listNow)
    const end = addZonedDays(start, LIST_VIEW_DAYS_AHEAD)
    return { start, end }
  }, [listNow])

  const queryStart = viewMode === 'list' ? listRange.start : week.start
  const queryEnd = viewMode === 'list' ? listRange.end : week.end

  const { events, loading, error } = useCalendarEvents(queryStart, queryEnd)
  const { events: openCoverage } = useOpenCoverageEvents()

  /** Formal substitute requests plus active events with no roster people listed. */
  const needsCoverageEvents = useMemo(() => {
    const byId = new Map<string, CalendarEvent>()
    for (const event of openCoverage) {
      byId.set(event.id, event)
    }
    for (const event of events) {
      if (eventNeedsCoverage(event) && !byId.has(event.id)) {
        byId.set(event.id, event)
      }
    }
    return [...byId.values()].sort((a, b) => a.startAt.getTime() - b.startAt.getTime())
  }, [events, openCoverage])

  const [editor, setEditor] = useState<EditorMode>({ kind: 'closed' })
  const [detail, setDetail] = useState<DetailMode>({ kind: 'closed' })
  /** Cached result of getEventById for out-of-range detail opens. */
  const [fetchedDetail, setFetchedDetail] = useState<{
    id: string
    event: CalendarEvent | null
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [formDirty, setFormDirty] = useState(false)
  const activeDayTabRef = useRef<HTMLButtonElement | null>(null)

  // Keep the selected day chip visible in the horizontal week strip on phones.
  useEffect(() => {
    activeDayTabRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [day.dateKey])

  const selectedFromLists =
    detail.kind === 'open'
      ? resolveSelectedEvent(detail.eventId, events, needsCoverageEvents)
      : null

  const selectedEvent =
    selectedFromLists ??
    (detail.kind === 'open' && fetchedDetail?.id === detail.eventId
      ? fetchedDetail.event
      : null)

  const detailLoading =
    detail.kind === 'open' && !selectedFromLists && fetchedDetail?.id !== detail.eventId

  const detailMissing =
    detail.kind === 'open' &&
    !selectedFromLists &&
    fetchedDetail?.id === detail.eventId &&
    fetchedDetail.event === null

  // Fetch by id only when the event is outside the week query and not in open coverage.
  useEffect(() => {
    if (detail.kind !== 'open' || selectedFromLists) {
      return
    }

    const eventId = detail.eventId
    let cancelled = false
    const { db } = getFirebaseClient()
    void getEventById(db, eventId)
      .then((event) => {
        if (!cancelled) {
          setFetchedDetail({ id: eventId, event })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedDetail({ id: eventId, event: null })
        }
      })

    return () => {
      cancelled = true
    }
  }, [detail, selectedFromLists])

  function closeEditor() {
    setEditor({ kind: 'closed' })
    setFormDirty(false)
    setActionError(null)
  }

  function requestCloseEditor() {
    if (formDirty && !window.confirm('Discard your changes? Your edits will be lost.')) {
      return
    }
    closeEditor()
  }

  function closeDetail() {
    setDetail({ kind: 'closed' })
    setFetchedDetail(null)
    setActionError(null)
  }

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
        closeEditor()
        setDetail({
          kind: 'open',
          eventId: editor.event.id,
          message: warning,
        })
      } else {
        const id = await createEvent(db, values, actorId)
        closeEditor()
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
        description="Family schedule shared with everyone in the household."
        actions={
          <Button
            type="button"
            onClick={() => {
              setFormDirty(false)
              setActionError(null)
              setEditor({
                kind: 'create',
                defaults: defaultFormValues({ assignedMemberId: member.id }),
              })
            }}
          >
            Add event
          </Button>
        }
      />

      <CoverageBanner
        events={needsCoverageEvents}
        memberNames={names}
        currentMemberId={member.id}
        busy={busy}
        onOpenEvent={(eventId) => {
          setActionError(null)
          setDetail({ kind: 'open', eventId })
        }}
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
        <div
          className={styles.viewToggle}
          role="group"
          aria-label="Calendar view"
        >
          <button
            type="button"
            className={classNames(
              styles.viewToggleBtn,
              viewMode === 'calendar' && styles.viewToggleBtnActive,
            )}
            aria-pressed={viewMode === 'calendar'}
            onClick={() => setViewMode('calendar')}
          >
            Calendar
          </button>
          <button
            type="button"
            className={classNames(
              styles.viewToggleBtn,
              viewMode === 'list' && styles.viewToggleBtnActive,
            )}
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
          >
            List
          </button>
        </div>

        {viewMode === 'calendar' ? (
          <div className={styles.desktopNav}>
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
        ) : (
          <p className={styles.rangeLabel}>
            Upcoming · next {LIST_VIEW_DAYS_AHEAD} days
          </p>
        )}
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

      {!loading && !error && viewMode === 'calendar' && events.length === 0 ? (
        <div className={styles.emptyWeek}>
          <EmptyState
            title="No events this week"
            message="Add a visit, outing, appointment, or Sunday dinner to get started."
            actions={
              <Button
                type="button"
                onClick={() => {
                  setFormDirty(false)
                  setActionError(null)
                  setEditor({
                    kind: 'create',
                    defaults: defaultFormValues({ assignedMemberId: member.id }),
                  })
                }}
              >
                Add event
              </Button>
            }
          />
        </div>
      ) : null}

      {!loading && !error && viewMode === 'list' && events.every((event) => event.endAt <= listNow) ? (
        <div className={styles.emptyWeek}>
          <EmptyState
            title="No upcoming events"
            message="Nothing is scheduled in the next few weeks. Add an event to fill the calendar."
            actions={
              <Button
                type="button"
                onClick={() => {
                  setFormDirty(false)
                  setActionError(null)
                  setEditor({
                    kind: 'create',
                    defaults: defaultFormValues({ assignedMemberId: member.id }),
                  })
                }}
              >
                Add event
              </Button>
            }
          />
        </div>
      ) : null}

      {!loading && !error && viewMode === 'list' ? (
        <EventListView
          events={events}
          memberNames={names}
          fromInstant={listNow}
          onSelectEvent={(eventId) => setDetail({ kind: 'open', eventId })}
        />
      ) : null}

      {!loading && !error && viewMode === 'calendar' ? (
        <>
          <div className={styles.day} data-testid="mobile-day-view">
            <div
              className={styles.mobileNav}
              role="tablist"
              aria-label="Days this week"
            >
              {week.days.map((d) => {
                const selected = d.dateKey === day.dateKey
                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    ref={selected ? activeDayTabRef : undefined}
                    className={classNames(
                      styles.mobileDayBtn,
                      selected && styles.mobileDayBtnActive,
                    )}
                    onClick={() => setAnchor(d.start)}
                  >
                    {formatInAppZone(d.start, 'EEE d')}
                  </button>
                )
              })}
            </div>
            <div className={styles.dayNav}>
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
              <p className={styles.dayHeading}>{formatZonedDayHeading(day.start)}</p>
            </div>
            <DayTimeline
              dayStart={day.start}
              dayEnd={day.end}
              events={events.filter((event) => event.startAt < day.end && event.endAt > day.start)}
              memberNames={names}
              onSelectEvent={(eventId) => setDetail({ kind: 'open', eventId })}
              onSelectSlot={(start) => {
                setFormDirty(false)
                setActionError(null)
                setEditor({
                  kind: 'create',
                  defaults: defaultFormValues({ startAt: start, assignedMemberId: member.id }),
                })
              }}
            />
          </div>

          <div className={styles.week}>
            <WeekTimeline
              days={week.days}
              events={events}
              memberNames={names}
              onSelectEvent={(eventId) => setDetail({ kind: 'open', eventId })}
              onSelectSlot={(start) => {
                setFormDirty(false)
                setActionError(null)
                setEditor({
                  kind: 'create',
                  defaults: defaultFormValues({ startAt: start, assignedMemberId: member.id }),
                })
              }}
            />
          </div>
        </>
      ) : null}

      {editor.kind !== 'closed' ? (
        <Sheet
          open
          title={editor.kind === 'edit' ? 'Edit event' : 'Add event'}
          onClose={requestCloseEditor}
        >
          <EventForm
            key={editor.kind === 'edit' ? editor.event.id : 'create'}
            defaultValues={
              editor.kind === 'create' ? editor.defaults : buildDuplicateFormValues(editor.event)
            }
            submitLabel={editor.kind === 'edit' ? 'Save changes' : 'Create event'}
            overlapCandidates={overlapCandidates}
            excludeEventId={editor.kind === 'edit' ? editor.event.id : undefined}
            onDirtyChange={setFormDirty}
            onCancel={closeEditor}
            onSubmit={handleSave}
          />
          {actionError ? (
            <p className={styles.actionError} role="alert" data-testid="save-error">
              {actionError}
            </p>
          ) : null}
        </Sheet>
      ) : null}

      {detail.kind === 'open' && selectedEvent ? (
        <Sheet open title={displayEventTitle(selectedEvent)} onClose={closeDetail}>
          <EventDetails
            key={selectedEvent.id}
            event={selectedEvent}
            members={formMembers}
            currentMemberId={member.id}
            isAdmin={member.role === 'admin'}
            busy={busy}
            message={detail.message ?? null}
            onClose={closeDetail}
            onEdit={() => {
              closeDetail()
              setFormDirty(false)
              setEditor({ kind: 'edit', event: selectedEvent })
            }}
            onCancelEvent={() => {
              if (!window.confirm('Cancel this event? It will leave the calendar.')) {
                return
              }
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await softCancelEvent(db, selectedEvent.id, member.id)
                closeDetail()
              })
            }}
            onRequestCoverage={(messageText) => {
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await requestCoverage(db, selectedEvent.id, member.id, messageText)
                setDetail({
                  kind: 'open',
                  eventId: selectedEvent.id,
                  message: 'Substitute request sent. The family can see it at the top of the calendar.',
                })
              })
            }}
            onCancelCoverage={() =>
              void withBusy(async () => {
                const { db } = getFirebaseClient()
                await cancelCoverageRequest(db, selectedEvent.id, member.id)
                setDetail({
                  kind: 'open',
                  eventId: selectedEvent.id,
                  message: 'Substitute request cancelled.',
                })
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
                setDetail({
                  kind: 'open',
                  eventId: selectedEvent.id,
                  message: 'You are now responsible for this event.',
                })
              })
            }
            onDuplicate={() => {
              closeDetail()
              setFormDirty(false)
              setEditor({
                kind: 'create',
                defaults: buildDuplicateFormValues(selectedEvent),
              })
            }}
            onCopyNextSunday={() => {
              closeDetail()
              setFormDirty(false)
              setEditor({
                kind: 'create',
                defaults: buildCopyToNextSundayValues(selectedEvent),
              })
            }}
          />
          {actionError ? (
            <p className={styles.actionError} role="alert" data-testid="detail-action-error">
              {actionError}
            </p>
          ) : null}
        </Sheet>
      ) : null}

      {detail.kind === 'open' && detailLoading ? (
        <Sheet open title="Event" onClose={closeDetail}>
          <LoadingState message="Loading event…" />
        </Sheet>
      ) : null}

      {detail.kind === 'open' && detailMissing ? (
        <Sheet open title="Event unavailable" onClose={closeDetail}>
          <EmptyState
            title="Event not found"
            message="This event may have been cancelled or is no longer available."
            actions={
              <Button type="button" onClick={closeDetail}>
                Close
              </Button>
            }
          />
        </Sheet>
      ) : null}
    </div>
  )
}
