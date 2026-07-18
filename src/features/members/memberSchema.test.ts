import { describe, expect, it } from 'vitest'
import { memberSchema } from './memberSchema'

describe('memberSchema', () => {
  it('accepts a valid member profile', () => {
    const result = memberSchema.safeParse({
      id: 'uid-1',
      displayName: 'Aunt Sally',
      email: 'sally@example.com',
      role: 'admin',
      active: true,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    })

    expect(result.success).toBe(true)
  })

  it('rejects an empty display name', () => {
    const result = memberSchema.safeParse({
      id: 'uid-1',
      displayName: '   ',
      email: 'sally@example.com',
      role: 'member',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    expect(result.success).toBe(false)
  })

  it('rejects an unknown role', () => {
    const result = memberSchema.safeParse({
      id: 'uid-1',
      displayName: 'Aunt Sally',
      email: 'sally@example.com',
      role: 'superuser',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    expect(result.success).toBe(false)
  })
})
