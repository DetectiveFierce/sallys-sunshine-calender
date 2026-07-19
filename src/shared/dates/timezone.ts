import { formatInTimeZone, fromZonedTime, toZonedTime } from 'date-fns-tz'
import { APP_TIMEZONE } from '@/config/calendar'

export { APP_TIMEZONE }

/** Instant as wall-clock parts in the application timezone. */
export type ZonedParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

/**
 * Convert a UTC instant to wall-clock parts in America/Chicago.
 */
export function getZonedParts(instant: Date, timeZone: string = APP_TIMEZONE): ZonedParts {
  const zoned = toZonedTime(instant, timeZone)
  return {
    year: zoned.getFullYear(),
    month: zoned.getMonth() + 1,
    day: zoned.getDate(),
    hour: zoned.getHours(),
    minute: zoned.getMinutes(),
    second: zoned.getSeconds(),
  }
}

/**
 * Build a UTC instant from wall-clock date/time in the application timezone.
 * Month is 1-based.
 */
export function zonedDateTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  timeZone: string = APP_TIMEZONE,
): Date {
  const local = new Date(year, month - 1, day, hour, minute, second, 0)
  return fromZonedTime(local, timeZone)
}

/** Start of the calendar day (00:00) in the application timezone, as a UTC instant. */
export function startOfZonedDay(instant: Date, timeZone: string = APP_TIMEZONE): Date {
  const parts = getZonedParts(instant, timeZone)
  return zonedDateTimeToUtc(parts.year, parts.month, parts.day, 0, 0, 0, timeZone)
}

/** Exclusive end of the calendar day (next midnight) in the application timezone. */
export function endOfZonedDay(instant: Date, timeZone: string = APP_TIMEZONE): Date {
  const start = startOfZonedDay(instant, timeZone)
  return addZonedDays(start, 1, timeZone)
}

/** Add whole calendar days in the application timezone (DST-safe). */
export function addZonedDays(
  instant: Date,
  days: number,
  timeZone: string = APP_TIMEZONE,
): Date {
  const parts = getZonedParts(instant, timeZone)
  const local = new Date(parts.year, parts.month - 1, parts.day + days, parts.hour, parts.minute, parts.second, 0)
  return fromZonedTime(local, timeZone)
}

/** Format an instant for display in the application timezone. */
export function formatInAppZone(
  instant: Date,
  pattern: string,
  timeZone: string = APP_TIMEZONE,
): string {
  return formatInTimeZone(instant, timeZone, pattern)
}

/** YYYY-MM-DD for the instant's calendar day in the application timezone. */
export function formatZonedDateKey(instant: Date, timeZone: string = APP_TIMEZONE): string {
  return formatInTimeZone(instant, timeZone, 'yyyy-MM-dd')
}

/** Human time like "9:00 a.m." in the application timezone. */
export function formatZonedTime(instant: Date, timeZone: string = APP_TIMEZONE): string {
  return formatInTimeZone(instant, timeZone, 'h:mm aaaa')
}

/** Human date like "Sun, Mar 8" in the application timezone. */
export function formatZonedDayHeading(instant: Date, timeZone: string = APP_TIMEZONE): string {
  return formatInTimeZone(instant, timeZone, 'EEE, MMM d')
}
