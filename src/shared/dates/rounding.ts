import { TIME_INCREMENT_MINUTES } from '@/config/calendar'
import { getZonedParts, zonedDateTimeToUtc } from './timezone'

/**
 * Round a wall-clock minute value to the nearest time increment (default 15).
 */
export function roundMinutesToIncrement(
  minutes: number,
  increment: number = TIME_INCREMENT_MINUTES,
): number {
  if (increment <= 0) {
    throw new Error('Time increment must be positive.')
  }
  return Math.round(minutes / increment) * increment
}

/**
 * Floor minutes to the previous increment (for range bounds).
 */
export function floorMinutesToIncrement(
  minutes: number,
  increment: number = TIME_INCREMENT_MINUTES,
): number {
  if (increment <= 0) {
    throw new Error('Time increment must be positive.')
  }
  return Math.floor(minutes / increment) * increment
}

/**
 * Snap an instant's local time to the nearest 15-minute boundary in the app timezone.
 * Hours may roll over when minutes round to 60.
 */
export function roundInstantToIncrement(
  instant: Date,
  increment: number = TIME_INCREMENT_MINUTES,
): Date {
  const parts = getZonedParts(instant)
  const totalMinutes = parts.hour * 60 + parts.minute
  const rounded = roundMinutesToIncrement(totalMinutes, increment)
  const hour = Math.floor(rounded / 60) % 24
  const minute = rounded % 60
  let dayOffset = 0
  if (rounded >= 24 * 60) {
    dayOffset = 1
  }
  const day = parts.day + dayOffset
  return zonedDateTimeToUtc(parts.year, parts.month, day, hour, minute, 0)
}

/** True when the instant's local minutes align to the increment. */
export function isAlignedToIncrement(
  instant: Date,
  increment: number = TIME_INCREMENT_MINUTES,
): boolean {
  const parts = getZonedParts(instant)
  return parts.minute % increment === 0 && parts.second === 0
}
