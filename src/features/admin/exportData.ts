import {
  collection,
  getDocs,
  orderBy,
  query,
  type Firestore,
} from 'firebase/firestore'
import type { CalendarEvent } from '@/features/events/event'
import { listAllEventsForExport } from '@/features/events/eventRepository'
import type { Member } from '@/features/members/member'
import { memberConverter } from '@/features/members/memberConverter'

export type ExportPayload = {
  exportedAt: string
  members: Array<Record<string, unknown>>
  events: Array<Record<string, unknown>>
}

function serializeMember(member: Member) {
  return {
    id: member.id,
    displayName: member.displayName,
    email: member.email,
    role: member.role,
    active: member.active,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  }
}

function serializeEvent(event: CalendarEvent) {
  return {
    id: event.id,
    type: event.type,
    title: event.title,
    location: event.location,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    assignedMemberId: event.assignedMemberId,
    attendeeNames: event.attendeeNames,
    appointmentDetails: event.appointmentDetails,
    sundayDinnerDetails: event.sundayDinnerDetails,
    notes: event.notes,
    coverage: event.coverage
      ? {
          ...event.coverage,
          requestedAt: event.coverage.requestedAt.toISOString(),
          coveredAt: event.coverage.coveredAt?.toISOString() ?? null,
        }
      : null,
    status: event.status,
    createdBy: event.createdBy,
    lastUpdatedBy: event.lastUpdatedBy,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  }
}

/** Export all members plus all events for admin backup. */
export async function buildAdminExport(db: Firestore): Promise<ExportPayload> {
  const membersSnap = await getDocs(
    query(collection(db, 'members').withConverter(memberConverter), orderBy('displayName', 'asc')),
  )
  const members = membersSnap.docs.map((document) => document.data())
  const events = await listAllEventsForExport(db)

  return {
    exportedAt: new Date().toISOString(),
    members: members.map(serializeMember),
    events: events.map(serializeEvent),
  }
}

export function exportFilename(date = new Date()): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `sallys-sunshine-export-${y}-${m}-${d}.json`
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export async function exportAndDownload(db: Firestore): Promise<string> {
  const payload = await buildAdminExport(db)
  const filename = exportFilename()
  downloadJson(filename, payload)
  return filename
}
