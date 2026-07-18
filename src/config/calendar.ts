/**
 * Shared calendar configuration for Sally's Sunshine Calendar.
 * Timezone and visual zone defaults are application-wide constants.
 */

/** Application display timezone. All event times render in this zone. */
export const APP_TIMEZONE = 'America/Chicago' as const

/** Hour rows on the calendar grid (full 24-hour day). */
export const HOURS_IN_DAY = 24

/** Event times snap to this many minutes. */
export const TIME_INCREMENT_MINUTES = 15

/**
 * Initial scroll target near the start of the daytime zones.
 * The plan targets approximately 8:30 a.m. while keeping all hours accessible.
 */
export const INITIAL_SCROLL_HOUR = 8.5

/**
 * Visual daytime zones only — not scheduling restrictions.
 * Times are local hours in APP_TIMEZONE.
 */
export const DAYTIME_ZONES = [
  { id: 'morning', label: 'Morning', startHour: 9, endHour: 12 },
  { id: 'midday', label: 'Midday', startHour: 12, endHour: 15 },
  { id: 'afternoon', label: 'Afternoon', startHour: 15, endHour: 17 },
] as const

export type DaytimeZone = (typeof DAYTIME_ZONES)[number]
