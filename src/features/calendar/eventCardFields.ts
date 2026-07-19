import type { CalendarEvent } from '@/features/events/event'
import {
  coverageNeededLabel,
  displayEventTitle,
  eventTypeLabel,
  formatEventPeople,
} from '@/features/events/event'
import { formatZonedTime } from '@/shared/dates'

/** Vertical padding inside the card (top + bottom), roughly matching CSS. */
const CARD_PADDING_Y_PX = 12
/** Gap between stacked field rows. */
const ROW_GAP_PX = 3
/** One text line for type / meta rows. */
const META_LINE_PX = 14
/** Title line height. */
const TITLE_LINE_PX = 17

export type EventCardFieldKey =
  | 'type'
  | 'title'
  | 'time'
  | 'people'
  | 'cooking'
  | 'cleaning'
  | 'cookingDish'
  | 'location'
  | 'appointment'
  | 'coverage'
  | 'notes'

export type EventCardField = {
  key: EventCardFieldKey
  text: string
  /** Visual role for styling. */
  role: 'type' | 'title' | 'time' | 'body' | 'coverage' | 'notes'
  testId?: string
}

/**
 * Build the ordered list of fields that have content for this event.
 * Only defined values appear — no empty placeholders.
 */
export function buildEventCardFields(
  event: CalendarEvent,
  memberNames: Map<string, string>,
): EventCardField[] {
  const fields: EventCardField[] = []
  const typeLabel = eventTypeLabel(event.type)
  const title = displayEventTitle(event)
  const customTitle = event.title.trim()
  const titleIsTypeOnly = customTitle.length === 0 || customTitle === typeLabel

  // Type label always identifies the event kind (border color alone is not enough).
  fields.push({ key: 'type', text: typeLabel, role: 'type' })

  // Only add a separate title line when it adds information beyond the type.
  if (!titleIsTypeOnly) {
    fields.push({ key: 'title', text: title, role: 'title' })
  } else {
    // Promote type to act as the title when there is no custom title.
    fields[0] = { key: 'title', text: typeLabel, role: 'title' }
  }

  fields.push({
    key: 'time',
    text: `${formatZonedTime(event.startAt)} – ${formatZonedTime(event.endAt)}`,
    role: 'time',
  })

  if (event.type === 'sunday_dinner') {
    const details = event.sundayDinnerDetails
    if (details && details.cookingNames.length > 0) {
      fields.push({
        key: 'cooking',
        text: `Cooking: ${details.cookingNames.join(', ')}`,
        role: 'body',
        testId: 'event-card-cooking',
      })
    }
    if (details?.cookingDish.trim()) {
      fields.push({
        key: 'cookingDish',
        text: details.cookingDish.trim(),
        role: 'body',
        testId: 'event-card-cooking-dish',
      })
    }
    if (details && details.cleaningNames.length > 0) {
      fields.push({
        key: 'cleaning',
        text: `Cleaning: ${details.cleaningNames.join(', ')}`,
        role: 'body',
        testId: 'event-card-cleaning',
      })
    }
  } else if (event.attendeeNames.length > 0) {
    fields.push({
      key: 'people',
      text: formatEventPeople(event, memberNames),
      role: 'body',
      testId: 'event-card-people',
    })
  }

  const location = event.location?.trim()
  if (location) {
    fields.push({ key: 'location', text: location, role: 'body' })
  }

  if (event.type === 'appointment' && event.appointmentDetails) {
    const provider = event.appointmentDetails.providerName.trim()
    const visitType = event.appointmentDetails.visitType.trim()
    const parts = [provider, visitType].filter(Boolean)
    if (parts.length > 0) {
      fields.push({ key: 'appointment', text: parts.join(' · '), role: 'body' })
    }
  }

  const neededLabel = coverageNeededLabel(event)
  if (neededLabel) {
    fields.push({ key: 'coverage', text: neededLabel, role: 'coverage' })
  } else if (event.coverage?.status === 'covered') {
    const original =
      memberNames.get(event.coverage.originalMemberId) ?? 'family member'
    fields.push({
      key: 'coverage',
      text: `Covered for ${original}`,
      role: 'coverage',
    })
  }

  const notes = event.notes.trim()
  if (notes) {
    fields.push({
      key: 'notes',
      text: notes,
      role: 'notes',
      testId: 'event-card-notes',
    })
  }

  return fields
}

function fieldHeightPx(field: EventCardField): number {
  return field.role === 'title' ? TITLE_LINE_PX : META_LINE_PX
}

/**
 * Pick a non-overlapping prefix of fields that fits in the card height.
 * Core identity (title + time) is preferred; extra fields fill remaining space in order.
 */
export function packEventCardFields(
  fields: EventCardField[],
  cardHeightPx: number,
): EventCardField[] {
  if (fields.length === 0) {
    return fields
  }

  // Unknown / missing height: show everything (overflow clips cleanly with no flex-shrink).
  if (!Number.isFinite(cardHeightPx) || cardHeightPx <= 0) {
    return fields
  }

  const budget = Math.max(cardHeightPx - CARD_PADDING_Y_PX, TITLE_LINE_PX + META_LINE_PX)
  const packed: EventCardField[] = []
  let used = 0

  for (const field of fields) {
    const h = fieldHeightPx(field)
    const gap = packed.length > 0 ? ROW_GAP_PX : 0
    if (used + gap + h > budget && packed.length >= 2) {
      // Keep at least title + time when present; stop adding further rows.
      break
    }
    if (used + gap + h > budget && packed.length < 2) {
      // Extremely short card: still show what we can one row at a time.
      packed.push(field)
      break
    }
    packed.push(field)
    used += gap + h
  }

  return packed.length > 0 ? packed : fields.slice(0, 1)
}
