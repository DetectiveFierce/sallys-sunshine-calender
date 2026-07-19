import { useEffect, useState } from 'react'
import type { CalendarEvent } from '@/features/events/event'
import { subscribeActiveEventsInRange } from '@/features/events/eventRepository'
import { getFirebaseClient } from '@/shared/firebase/config'

/** Realtime active events whose start times fall in the visible range (with buffer). */
export function useCalendarEvents(rangeStart: Date, rangeEnd: Date) {
  const rangeStartMs = rangeStart.getTime()
  const rangeEndMs = rangeEnd.getTime()
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const { db } = getFirebaseClient()
    const start = new Date(rangeStartMs)
    const end = new Date(rangeEndMs)
    const unsubscribe = subscribeActiveEventsInRange(
      db,
      start,
      end,
      (next) => {
        setEvents(next)
        setLoading(false)
        setError(null)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
    return unsubscribe
  }, [rangeStartMs, rangeEndMs])

  return { events, loading, error }
}
