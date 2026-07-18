import { describe, expect, it } from 'vitest'
import { APP_TIMEZONE, DAYTIME_ZONES, TIME_INCREMENT_MINUTES } from './calendar'

describe('calendar config', () => {
  it('uses America/Chicago as the application timezone', () => {
    expect(APP_TIMEZONE).toBe('America/Chicago')
  })

  it('uses 15-minute time increments', () => {
    expect(TIME_INCREMENT_MINUTES).toBe(15)
  })

  it('defines the three daytime visual zones', () => {
    expect(DAYTIME_ZONES).toHaveLength(3)
    expect(DAYTIME_ZONES[0]).toMatchObject({ startHour: 9, endHour: 12 })
    expect(DAYTIME_ZONES[1]).toMatchObject({ startHour: 12, endHour: 15 })
    expect(DAYTIME_ZONES[2]).toMatchObject({ startHour: 15, endHour: 17 })
  })
})
