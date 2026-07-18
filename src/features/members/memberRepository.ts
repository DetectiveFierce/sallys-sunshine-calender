import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
  type Firestore,
} from 'firebase/firestore'
import type { Member } from './member'
import { memberConverter } from './memberConverter'

const MEMBERS_COLLECTION = 'members'

export function membersCollection(db: Firestore) {
  return collection(db, MEMBERS_COLLECTION).withConverter(memberConverter)
}

export function memberDoc(db: Firestore, memberId: string) {
  return doc(db, MEMBERS_COLLECTION, memberId).withConverter(memberConverter)
}

/**
 * Loads a member profile by Firebase Auth UID.
 * Returns null when the document does not exist.
 */
export async function getMemberById(db: Firestore, memberId: string): Promise<Member | null> {
  const snapshot = await getDoc(memberDoc(db, memberId))
  return snapshot.exists() ? snapshot.data() : null
}

/**
 * Loads active members ordered by display name for assignment dropdowns.
 */
export async function listActiveMembers(db: Firestore): Promise<Member[]> {
  const activeQuery = query(
    membersCollection(db),
    where('active', '==', true),
    orderBy('displayName', 'asc'),
  )
  const snapshot = await getDocs(activeQuery)
  return snapshot.docs.map((document) => document.data())
}
