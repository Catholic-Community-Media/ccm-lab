import { describe, expect, it } from 'vitest'
import { qrFilename } from '@/components/admin/qrFilename'

describe('qrFilename', () => {
  it('names files after the path', () => {
    expect(qrFilename('/2023-italy-pilgrimage', 'png')).toBe('ccm-qr-2023-italy-pilgrimage.png')
    expect(qrFilename('/', 'png')).toBe('ccm-qr-home.png')
    expect(qrFilename('/shows/wake-up', 'svg')).toBe('ccm-qr-shows-wake-up.svg')
  })
})
