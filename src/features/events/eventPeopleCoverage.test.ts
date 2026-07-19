import { describe, expect, it } from 'vitest'
import {
  coverageNeedKind,
  coverageNeededLabel,
  eventNeedsCoverage,
  formatEventPeople,
} from './event'

describe('coverage need from people', () => {
  it('treats empty roster people as needing coverage', () => {
    const event = {
      status: 'active' as const,
      type: 'visit' as const,
      attendeeNames: [] as string[],
      sundayDinnerDetails: null,
      coverage: null,
    }
    expect(coverageNeedKind(event)).toBe('no_people')
    expect(eventNeedsCoverage(event)).toBe(true)
    expect(coverageNeededLabel(event)).toBe('Substitute needed')
  })

  it('prefers an open substitute request over empty people', () => {
    const event = {
      status: 'active' as const,
      type: 'visit' as const,
      attendeeNames: [] as string[],
      sundayDinnerDetails: null,
      coverage: {
        status: 'needed' as const,
        originalMemberId: 'm1',
        replacementMemberId: null,
        requestedAt: new Date(),
        coveredAt: null,
        message: '',
      },
    }
    expect(coverageNeedKind(event)).toBe('substitute_request')
  })

  it('does not flag events that already have people listed', () => {
    const event = {
      status: 'active' as const,
      type: 'visit' as const,
      attendeeNames: ['Aidan'],
      sundayDinnerDetails: null,
      coverage: null,
    }
    expect(eventNeedsCoverage(event)).toBe(false)
    expect(formatEventPeople(event)).toBe('Aidan')
  })

  it('uses cooking and cleaning roles for sunday dinner coverage', () => {
    const empty = {
      status: 'active' as const,
      type: 'sunday_dinner' as const,
      attendeeNames: [] as string[],
      sundayDinnerDetails: null,
      coverage: null,
    }
    expect(coverageNeedKind(empty)).toBe('no_people')

    const withRoles = {
      ...empty,
      sundayDinnerDetails: {
        cookingNames: ['Aidan'],
        cleaningNames: [] as string[],
        cookingDish: 'Soup',
      },
    }
    expect(eventNeedsCoverage(withRoles)).toBe(false)
    expect(formatEventPeople(withRoles)).toBe('Cooking: Aidan')
  })

  it('ignores cancelled events', () => {
    const event = {
      status: 'cancelled' as const,
      type: 'visit' as const,
      attendeeNames: [] as string[],
      sundayDinnerDetails: null,
      coverage: null,
    }
    expect(eventNeedsCoverage(event)).toBe(false)
  })
})
