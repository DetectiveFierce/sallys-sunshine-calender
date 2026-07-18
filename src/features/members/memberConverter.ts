import type {
  DocumentData,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
  Timestamp,
} from 'firebase/firestore'
import type { Member, MemberRole } from './member'
import { memberSchema } from './memberSchema'

function toDate(value: unknown, field: string): Date {
  if (value instanceof Date) {
    return value
  }

  if (
    value !== null &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    return (value as Timestamp).toDate()
  }

  throw new Error(`Member field "${field}" is not a valid timestamp.`)
}

function isMemberRole(value: unknown): value is MemberRole {
  return value === 'admin' || value === 'member'
}

export const memberConverter: FirestoreDataConverter<Member> = {
  toFirestore(member: Member): DocumentData {
    return {
      displayName: member.displayName,
      email: member.email,
      role: member.role,
      active: member.active,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    }
  },

  fromFirestore(snapshot: QueryDocumentSnapshot, options?: SnapshotOptions): Member {
    const data = snapshot.data(options)
    const candidate = {
      id: snapshot.id,
      displayName: data.displayName,
      email: data.email,
      role: isMemberRole(data.role) ? data.role : data.role,
      active: data.active,
      createdAt: toDate(data.createdAt, 'createdAt'),
      updatedAt: toDate(data.updatedAt, 'updatedAt'),
    }

    return memberSchema.parse(candidate)
  },
}
