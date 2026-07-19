import { z } from 'zod'
import { TIME_INCREMENT_MINUTES } from '@/config/calendar'
import { getFamilyRoster, sanitizeAttendeeNames } from '@/config/familyRoster'
import { getZonedParts } from '@/shared/dates'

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

export const appointmentDetailsSchema = z.object({
  providerName: z.string().trim().min(1, 'Provider name is required').max(120),
  visitType: z.string().trim().min(1, 'Visit type is required').max(120),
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

export const calendarEventSchema = z
  .object({
    id: z.string().min(1),
    type: eventTypeSchema,
    title: z.string().trim().min(1, 'Title is required').max(120),
    location: z.string().trim().max(200).nullable(),
    startAt: z.date(),
    endAt: z.date(),
    assignedMemberId: z.string().min(1).nullable(),
    attendeeNames: z.array(z.string().min(1).max(80)).max(50),
    appointmentDetails: appointmentDetailsSchema.nullable(),
    notes: z.string().max(4000),
    coverage: eventCoverageSchema.nullable(),
    status: eventStatusSchema,
    createdBy: z.string().min(1),
    lastUpdatedBy: z.string().min(1),
    createdAt: z.date(),
    updatedAt: z.date(),
  })
  .superRefine((event, ctx) => {
    const allowed = new Set(getFamilyRoster())
    for (const name of event.attendeeNames) {
      if (!allowed.has(name)) {
        ctx.addIssue({
          code: 'custom',
          message: `"${name}" is not on the family list.`,
          path: ['attendeeNames'],
        })
        break
      }
    }
    if (event.endAt.getTime() <= event.startAt.getTime()) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must be after start time.',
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
    if (event.type === 'appointment') {
      if (!event.appointmentDetails) {
        ctx.addIssue({
          code: 'custom',
          message: 'Appointments require provider details.',
          path: ['appointmentDetails'],
        })
      }
    } else if (event.appointmentDetails !== null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Only appointments may include appointment details.',
        path: ['appointmentDetails'],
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
    title: z.string().trim().min(1, 'Title is required').max(120),
    location: z.string().trim().max(200),
    startAt: z.date(),
    endAt: z.date(),
    assignedMemberId: z.string().nullable(),
    attendeeNames: z.array(z.string().min(1).max(80)).max(50),
    providerName: z.string().trim().max(120),
    visitType: z.string().trim().max(120),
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
    if (form.endAt.getTime() <= form.startAt.getTime()) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must be after start time.',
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
    if (form.type === 'appointment') {
      if (!form.providerName.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: 'Provider name is required for appointments.',
          path: ['providerName'],
        })
      }
      if (!form.visitType.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: 'Visit type is required for appointments.',
          path: ['visitType'],
        })
      }
    }
  })

export type EventFormValues = z.infer<typeof eventFormSchema>
