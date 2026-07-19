import { describe, expect, it } from 'vitest'
import { zonedDateTimeToUtc } from '@/shared/dates'
import { SAME_PERSON_OVERLAP_WARNING, samePersonOverlapWarning } from './overlapWarning'

describe('samePersonOverlapWarning', () => {
  const existing = [
    {
      id: 'a',
      startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
      assignedMemberId: 'm1',
    },
    {
      id: 'b',
      startAt: zonedDateTimeToUtc(2026, 4, 15, 14, 0, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 15, 0, 0),
      assignedMemberId: 'm2',
    },
  ]

  it('warns when the same person has an overlapping assignment', () => {
    const warning = samePersonOverlapWarning(existing, {
      id: 'draft',
      startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 30, 0),
      endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 30, 0),
      assignedMemberId: 'm1',
    })
    expect(warning).toBe(SAME_PERSON_OVERLAP_WARNING)
  })

  it('does not warn for a different member or non-overlapping times', () => {
    expect(
      samePersonOverlapWarning(existing, {
        id: 'draft',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 30, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 30, 0),
        assignedMemberId: 'm2',
      }),
    ).toBeNull()

    expect(
      samePersonOverlapWarning(existing, {
        id: 'draft',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 11, 0, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 12, 0, 0),
        assignedMemberId: 'm1',
      }),
    ).toBeNull()
  })

  it('does not warn for unassigned drafts', () => {
    expect(
      samePersonOverlapWarning(existing, {
        id: 'draft',
        startAt: zonedDateTimeToUtc(2026, 4, 15, 9, 0, 0),
        endAt: zonedDateTimeToUtc(2026, 4, 15, 10, 0, 0),
        assignedMemberId: null,
      }),
    ).toBeNull()
  })

  it('excludes the event being edited from self-comparison', () => {
    const warning = samePersonOverlapWarning(existing, existing[0]!, {
      excludeEventId: 'a',
    })
    expect(warning).toBeNull()
  })
})
