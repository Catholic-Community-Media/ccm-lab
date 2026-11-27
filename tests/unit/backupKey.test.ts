import { describe, expect, it } from 'vitest'
import { backupKey } from '../../deploy/droplet/backup-db.mjs'

describe('backupKey', () => {
  it('names dumps by UTC minute under db/', () => {
    expect(backupKey(new Date('2026-11-27T08:30:59Z'))).toBe('db/ccm-droplet-2026-11-27T0830Z.dump')
  })
})
