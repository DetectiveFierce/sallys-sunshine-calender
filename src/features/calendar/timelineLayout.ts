import { HOURS_IN_DAY } from '@/config/calendar'

export const HOUR_HEIGHT_PX = 56
export const DAY_HEIGHT_PX = HOURS_IN_DAY * HOUR_HEIGHT_PX
export const TIME_GUTTER_PX = 56

export function formatHourLabel(hour: number): string {
  if (hour === 0) {
    return '12 a.m.'
  }
  if (hour === 12) {
    return '12 p.m.'
  }
  if (hour < 12) {
    return `${hour} a.m.`
  }
  return `${hour - 12} p.m.`
}
