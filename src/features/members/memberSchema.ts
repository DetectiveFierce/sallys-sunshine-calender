import { z } from 'zod'

export const memberRoleSchema = z.enum(['admin', 'member'])

/**
 * Client-side validation for member documents read from Firestore.
 * Server-side shape is also enforced by Security Rules.
 */
export const memberSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  role: memberRoleSchema,
  active: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

export type MemberInput = z.infer<typeof memberSchema>
