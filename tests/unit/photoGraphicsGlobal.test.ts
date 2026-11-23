import { describe, expect, it } from 'vitest'
import { PhotoGraphics } from '@/globals/PhotoGraphics'
import { buildStaffNav } from '@/lib/staff/nav'
import { canUse } from '@/lib/staff/tools'

describe('Photo graphics global', () => {
  it('admins only; tags limited to brand colours; fallback photo is a Media upload', () => {
    expect(PhotoGraphics.slug).toBe('photoGraphics')
    const f = (n: string) => PhotoGraphics.fields.find((x) => 'name' in x && x.name === n) as Record<string, any>
    expect(f('tags').fields[0].fields.find((x: any) => x.name === 'color').options.map((o: any) => o.value)).toEqual(['red', 'navy', 'gold', 'blue'])
    expect(f('fallbackPhoto')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(canUse('admin', 'photoGraphics')).toBe(true)
    expect(canUse('editor', 'photoGraphics')).toBe(false)
    expect(buildStaffNav('admin').find((s) => s.label === 'Website')!.links.map((l) => l.id)).toContain('photoGraphics')
  })
})
