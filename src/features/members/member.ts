/**
 * Domain model for family members.
 * Document IDs match Firebase Authentication UIDs.
 */

export type MemberRole = 'admin' | 'member'

export type Member = {
  id: string
  displayName: string
  email: string
  role: MemberRole
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export function isAdmin(member: Member): boolean {
  return member.role === 'admin' && member.active
}

export function isActiveMember(member: Member | null | undefined): member is Member {
  return Boolean(member?.active)
}
