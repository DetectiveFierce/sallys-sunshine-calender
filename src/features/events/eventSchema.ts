import { z } from 'zod'
import { TIME_INCREMENT_MINUTES } from '@/config/calendar'
import { getFamilyRoster, sanitizeAttendeeNames } from '@/config/familyRoster'
import { formatZonedDateKey, getZonedParts } from '@/shared/dates'

export const eventTypeSchema = z.enum([
  'visit',
  'outing',
  'appointment',
  'sunday_dinner',
  'sunday_cleanup',
  'general',
])

export const eventStatusSchema = z.enum(['active', 'cancelled'])

export const coverageStatusSchema = z.enum(['needed', 'covered'])

/** Appointment extras are optional — empty strings are allowed. */
export const appointmentDetailsSchema = z.object({
  providerName: z.string().trim().max(120),
  visitType: z.string().trim().max(120),
})

/** Sunday dinner roles and dish — all optional, only valid on sunday_dinner. */
export const sundayDinnerDetailsSchema = z.object({
  cookingNames: z.array(z.string().min(1).max(80)).max(50),
  cleaningNames: z.array(z.string().min(1).max(80)).max(50),
  cookingDish: z.string().trim().max(200),
})

export const eventCoverageSchema = z
  .object({
    status: coverageStatusSchema,
    originalMemberId: z.string().min(1),
    replacementMemberId: z.string().min(1).nullable(),
    requestedAt: z.date(),
    coveredAt: z.date().nullable(),
    message: z.string().max(280),
  })
  .superRefine((coverage, ctx) => {
    if (coverage.status === 'covered') {
      if (!coverage.replacementMemberId) {
        ctx.addIssue({
          code: 'custom',
          message: 'Covered requests need a replacement member.',
          path: ['replacementMemberId'],
        })
      }
      if (coverage.replacementMemberId === coverage.originalMemberId) {
        ctx.addIssue({
          code: 'custom',
          message: 'Replacement cannot be the original member.',
          path: ['replacementMemberId'],
        })
      }
      if (!coverage.coveredAt) {
        ctx.addIssue({
          code: 'custom',
          message: 'Covered requests need a covered time.',
          path: ['coveredAt'],
        })
      }
    }
    if (coverage.status === 'needed' && coverage.replacementMemberId !== null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Open requests cannot have a replacement yet.',
        path: ['replacementMemberId'],
      })
    }
  })

function isAligned(date: Date): boolean {
  const parts = getZonedParts(date)
  return parts.minute % TIME_INCREMENT_MINUTES === 0 && parts.second === 0
}

function refineRosterNames(
  names: string[],
  path: (string | number)[],
  ctx: z.RefinementCtx,
): void {
  const allowed = new Set(getFamilyRoster())
  for (const name of names) {
    if (!allowed.has(name)) {
      ctx.addIssue({
        code: 'custom',
        message: `"${name}" is not on the family list.`,
        path,
      })
      break
    }
  }
}

export const calendarEventSchema = z
  .object({
    id: z.string().min(1),
    type: eventTypeSchema,
    title: z.string().trim().max(120),
    location: z.string().trim().max(200).nullable(),
    startAt: z.date(),
    endAt: z.date(),
    assignedMemberId: z.string().min(1).nullable(),
    attendeeNames: z.array(z.string().min(1).max(80)).max(50),
    appointmentDetails: appointmentDetailsSchema.nullable(),
    sundayDinnerDetails: sundayDinnerDetailsSchema.nullable(),
    notes: z.string().max(4000),
    coverage: eventCoverageSchema.nullable(),
    status: eventStatusSchema,
    createdBy: z.string().min(1),
    lastUpdatedBy: z.string().min(1),
    createdAt: z.date(),
    updatedAt: z.date(),
  })
  .superRefine((event, ctx) => {
    refineRosterNames(event.attendeeNames, ['attendeeNames'], ctx)
    if (event.sundayDinnerDetails) {
      refineRosterNames(event.sundayDinnerDetails.cookingNames, ['sundayDinnerDetails', 'cookingNames'], ctx)
      refineRosterNames(
        event.sundayDinnerDetails.cleaningNames,
        ['sundayDinnerDetails', 'cleaningNames'],
        ctx,
      )
    }
    if (event.endAt.getTime() <= event.startAt.getTime()) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must be after start time.',
        path: ['endAt'],
      })
    }
    if (formatZonedDateKey(event.startAt) !== formatZonedDateKey(event.endAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Events must start and end on the same day.',
        path: ['endAt'],
      })
    }
    if (!isAligned(event.startAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Start time must use 15-minute increments.',
        path: ['startAt'],
      })
    }
    if (!isAligned(event.endAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must use 15-minute increments.',
        path: ['endAt'],
      })
    }
    if (event.type !== 'appointment' && event.appointmentDetails !== null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Only appointments may include appointment details.',
        path: ['appointmentDetails'],
      })
    }
    if (event.type !== 'sunday_dinner' && event.sundayDinnerDetails !== null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Only Sunday dinner events may include cooking and cleaning roles.',
        path: ['sundayDinnerDetails'],
      })
    }
    if (event.status === 'cancelled' && event.coverage?.status === 'needed') {
      ctx.addIssue({
        code: 'custom',
        message: 'Cancelled events cannot have open coverage requests.',
        path: ['coverage'],
      })
    }
  })

/** Form input before create/update (no server-owned fields). */
export const eventFormSchema = z
  .object({
    type: eventTypeSchema,
    // Title is optional; empty strings are filled with the event type label on save.
    title: z.string().max(120),
    location: z.string().trim().max(200),
    startAt: z.date(),
    endAt: z.date(),
    assignedMemberId: z.string().nullable(),
    attendeeNames: z.array(z.string().min(1).max(80)).max(50),
    providerName: z.string().trim().max(120),
    visitType: z.string().trim().max(120),
    cookingNames: z.array(z.string().min(1).max(80)).max(50),
    cleaningNames: z.array(z.string().min(1).max(80)).max(50),
    cookingDish: z.string().max(200),
    notes: z.string().max(4000),
  })
  .superRefine((form, ctx) => {
    const cleaned = sanitizeAttendeeNames(form.attendeeNames)
    if (cleaned.length !== form.attendeeNames.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose people from the family list only.',
        path: ['attendeeNames'],
      })
    }
    const cleanedCooking = sanitizeAttendeeNames(form.cookingNames)
    if (cleanedCooking.length !== form.cookingNames.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose people from the family list only.',
        path: ['cookingNames'],
      })
    }
    const cleanedCleaning = sanitizeAttendeeNames(form.cleaningNames)
    if (cleanedCleaning.length !== form.cleaningNames.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose people from the family list only.',
        path: ['cleaningNames'],
      })
    }
    if (form.endAt.getTime() <= form.startAt.getTime()) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must be after start time.',
        path: ['endAt'],
      })
    }
    if (formatZonedDateKey(form.startAt) !== formatZonedDateKey(form.endAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Events must start and end on the same day.',
        path: ['endAt'],
      })
    }
    if (!isAligned(form.startAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Start time must use 15-minute increments.',
        path: ['startAt'],
      })
    }
    if (!isAligned(form.endAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must use 15-minute increments.',
        path: ['endAt'],
      })
    }
  })

export type EventFormValues = z.infer<typeof eventFormSchema>
