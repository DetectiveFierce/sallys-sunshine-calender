import { useEffect, useState } from 'react'
import {
  subscribeActiveEventsInRange,
  subscribeOpenCoverageEvents,
} from '@/features/events/eventRepository'
import type { CalendarEvent } from '@/features/events/event'
import { getFirebaseClient } from '@/shared/firebase/config'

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

export function useOpenCoverageEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const { db } = getFirebaseClient()
    const unsubscribe = subscribeOpenCoverageEvents(
      db,
      (next) => {
        setEvents(next)
        setError(null)
      },
      (err) => setError(err.message),
    )
    return unsubscribe
  }, [])

  return { events, error }
}
