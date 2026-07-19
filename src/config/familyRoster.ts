import rosterSource from './family-members.txt?raw'

/**
 * Family people who can be marked as attending an event.
 * Source of truth: src/config/family-members.txt (one name per line).
 */
export function getFamilyRoster(): string[] {
  return rosterSource
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export function isRosterName(name: string): boolean {
  return getFamilyRoster().includes(name)
}

export function sanitizeAttendeeNames(names: string[]): string[] {
  const allowed = new Set(getFamilyRoster())
  const unique = new Set<string>()
  for (const name of names) {
    const trimmed = name.trim()
    if (allowed.has(trimmed)) {
      unique.add(trimmed)
    }
  }
  // Keep roster order for stable display
  return getFamilyRoster().filter((name) => unique.has(name))
}
