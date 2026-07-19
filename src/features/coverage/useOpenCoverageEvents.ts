import { useEffect, useState } from 'react'
import type { CalendarEvent } from '@/features/events/event'
import { getFirebaseClient } from '@/shared/firebase/config'
import { subscribeOpenCoverageEvents } from './coverageRepository'

/** Realtime list of active events that need a substitute. */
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
