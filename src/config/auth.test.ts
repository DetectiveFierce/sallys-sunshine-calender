import { describe, expect, it } from 'vitest'
import { FAMILY_PASSWORD, FAMILY_USERNAME, isValidFamilyLogin } from './auth'

describe('family login config', () => {
  it('accepts only the single shared account', () => {
    expect(isValidFamilyLogin(FAMILY_USERNAME, FAMILY_PASSWORD)).toBe(true)
    expect(isValidFamilyLogin('user', 'kopps-family')).toBe(true)
    expect(isValidFamilyLogin('USER', 'kopps-family')).toBe(true)
    expect(isValidFamilyLogin('user', 'wrong')).toBe(false)
    expect(isValidFamilyLogin('other', 'kopps-family')).toBe(false)
  })
})
