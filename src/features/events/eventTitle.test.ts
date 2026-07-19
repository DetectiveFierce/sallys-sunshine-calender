import { describe, expect, it } from 'vitest'
import { displayEventTitle, resolveEventTitle } from './event'

describe('resolveEventTitle', () => {
  it('uses a provided title', () => {
    expect(resolveEventTitle('Morning check-in', 'visit')).toBe('Morning check-in')
  })

  it('falls back to the event type label when title is blank', () => {
    expect(resolveEventTitle('', 'visit')).toBe('Visiting')
    expect(resolveEventTitle('   ', 'sunday_dinner')).toBe('Sunday dinner')
  })
})

describe('displayEventTitle', () => {
  it('falls back to type when the stored title is empty', () => {
    expect(displayEventTitle({ title: '', type: 'outing' })).toBe('Outing')
  })
})
