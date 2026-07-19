/**
 * Single shared family login for the MVP.
 * Firebase Auth still uses an email under the hood (required by Firebase).
 */
export const FAMILY_USERNAME = 'user' as const
export const FAMILY_PASSWORD = 'kopps-family' as const

/** Firebase Auth email mapped from the family username. */
export const FAMILY_AUTH_EMAIL = 'user@kopps.family' as const

export const FAMILY_DISPLAY_NAME = 'Kopps family' as const
export const FAMILY_MEMBER_ROLE = 'admin' as const

export function isValidFamilyLogin(username: string, password: string): boolean {
  return (
    username.trim().toLowerCase() === FAMILY_USERNAME && password === FAMILY_PASSWORD
  )
}
