import { findOverlappingPairs } from '@/shared/dates'

export type OverlapCandidate = {
  id: string
  startAt: Date
  endAt: Date
  assignedMemberId: string | null
}

export const SAME_PERSON_OVERLAP_WARNING =
  'Warning: this person is already assigned to another overlapping event. You can still save.'

/**
 * Returns a warn-only message when the draft assignment overlaps another event
 * for the same responsible member. Never blocks save — callers must still allow submit.
 */
export function samePersonOverlapWarning(
  existing: OverlapCandidate[],
  draft: OverlapCandidate,
  options?: { excludeEventId?: string | undefined },
): string | null {
  if (!draft.assignedMemberId) {
    return null
  }

  const candidates = existing.filter(
    (event) => event.id !== options?.excludeEventId && event.id !== draft.id,
  )

  const pairs = findOverlappingPairs([
    ...candidates,
    {
      id: draft.id,
      startAt: draft.startAt,
      endAt: draft.endAt,
      assignedMemberId: draft.assignedMemberId,
    },
  ])

  const overlapsDraft = pairs.some((pair) => pair.a === draft.id || pair.b === draft.id)
  return overlapsDraft ? SAME_PERSON_OVERLAP_WARNING : null
}
