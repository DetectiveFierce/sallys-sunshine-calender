import { describe, expect, it } from 'vitest'
import { getFamilyRoster, sanitizeAttendeeNames } from './familyRoster'

describe('family roster', () => {
  it('loads names from the colocated family-members roster file', () => {
    const roster = getFamilyRoster()
    expect(roster.length).toBeGreaterThan(10)
    expect(roster).toContain('Aidan')
    expect(roster).toContain('Jim')
    expect(roster).toContain('Regan')
  })

  it('keeps only valid roster names in roster order', () => {
    expect(sanitizeAttendeeNames(['Regan', 'NotAPerson', 'Aidan', 'Aidan'])).toEqual([
      'Aidan',
      'Regan',
    ])
  })
})
