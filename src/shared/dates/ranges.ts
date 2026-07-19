import { APP_TIMEZONE } from '@/config/calendar'
import {
  addZonedDays,
  endOfZonedDay,
  formatInAppZone,
  formatZonedDateKey,
  getZonedParts,
  startOfZonedDay,
  zonedDateTimeToUtc,
} from './timezone'

export type DayRange = {
  /** Inclusive start (midnight local). */
  start: Date
  /** Exclusive end (next midnight local). */
  end: Date
  dateKey: string
}

export type WeekRange = {
  /** Inclusive start (Sunday 00:00 local). */
  start: Date
  /** Exclusive end (following Sunday 00:00 local). */
  end: Date
  days: DayRange[]
  label: string
}

/**
 * Week starts on Sunday in the application timezone.
 */
export function startOfZonedWeek(instant: Date, timeZone: string = APP_TIMEZONE): Date {
  const dayStart = startOfZonedDay(instant, timeZone)
  const parts = getZonedParts(dayStart, timeZone)
  // JS: 0 = Sunday
  const localForDow = new Date(parts.year, parts.month - 1, parts.day)
  const dayOfWeek = localForDow.getDay()
  return addZonedDays(dayStart, -dayOfWeek, timeZone)
}

export function getDayRange(instant: Date, timeZone: string = APP_TIMEZONE): DayRange {
  const start = startOfZonedDay(instant, timeZone)
  const end = endOfZonedDay(instant, timeZone)
  return {
    start,
    end,
    dateKey: formatZonedDateKey(start, timeZone),
  }
}

export function getWeekRange(instant: Date, timeZone: string = APP_TIMEZONE): WeekRange {
  const start = startOfZonedWeek(instant, timeZone)
  const end = addZonedDays(start, 7, timeZone)
  const days: DayRange[] = []
  for (let i = 0; i < 7; i += 1) {
    days.push(getDayRange(addZonedDays(start, i, timeZone), timeZone))
  }
  const label = `${formatInAppZone(start, 'MMM d', timeZone)} – ${formatInAppZone(
    addZonedDays(start, 6, timeZone),
    'MMM d, yyyy',
    timeZone,
  )}`
  return { start, end, days, label }
}

export function shiftDayRange(range: DayRange, days: number, timeZone: string = APP_TIMEZONE): DayRange {
  return getDayRange(addZonedDays(range.start, days, timeZone), timeZone)
}

export function shiftWeekRange(range: WeekRange, weeks: number, timeZone: string = APP_TIMEZONE): WeekRange {
  return getWeekRange(addZonedDays(range.start, weeks * 7, timeZone), timeZone)
}

/** Parse a YYYY-MM-DD key into a day range in the application timezone. */
export function dayRangeFromDateKey(dateKey: string, timeZone: string = APP_TIMEZONE): DayRange {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) {
    throw new Error(`Invalid date key: ${dateKey}`)
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const start = zonedDateTimeToUtc(year, month, day, 0, 0, 0, timeZone)
  return getDayRange(start, timeZone)
}
