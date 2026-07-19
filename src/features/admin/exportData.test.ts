import { describe, expect, it } from 'vitest'
import { exportFilename } from './exportData'

describe('exportFilename', () => {
  it('builds a dated JSON filename', () => {
    const name = exportFilename(new Date('2026-04-15T12:00:00.000Z'))
    expect(name).toBe('sallys-sunshine-export-2026-04-15.json')
  })
})
