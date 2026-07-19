import { useEffect, useState } from 'react'
import { getFirebaseClient } from '@/shared/firebase/config'
import type { Member } from './member'
import { listActiveMembers } from './memberRepository'

export function useActiveMembers() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const { db } = getFirebaseClient()
    listActiveMembers(db)
      .then((list) => {
        if (!cancelled) {
          setMembers(list)
          setError(null)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load family members.')
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { members, loading, error }
}

export function memberNameMap(members: Member[]): Map<string, string> {
  return new Map(members.map((member) => [member.id, member.displayName]))
}
