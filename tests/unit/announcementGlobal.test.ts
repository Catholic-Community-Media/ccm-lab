import { describe, expect, it } from 'vitest'
import { Announcement, validateAnnouncementText, validateEnds } from '@/globals/Announcement'
import { textToLexical } from '@/lib/richText/textToLexical'

describe('Announcement global', () => {
  it('has the agreed fields in order', () => {
    const names = JSON.stringify(Announcement.fields).match(/"name":"(\w+)"/g)?.map((m) => m.slice(8, -1))
    expect(names).toEqual(['enabled', 'text', 'icon', 'tone', 'startsAt', 'endsAt', 'hideDuringPledge'])
    expect(Announcement.slug).toBe('announcement')
  })
  it('requires text only when shown', () => {
    expect(validateAnnouncementText(textToLexical(''), { siblingData: { enabled: true } })).toBe('Type the announcement, or untick Show announcement.')
    expect(validateAnnouncementText(textToLexical(''), { siblingData: { enabled: false } })).toBe(true)
    expect(validateAnnouncementText(textToLexical('Hi'), { siblingData: { enabled: true } })).toBe(true)
  })
  it('Ends must be after Starts', () => {
    expect(validateEnds('2026-11-25T10:00:00.000Z', { siblingData: { startsAt: '2026-11-25T12:00:00.000Z' } })).toBe('Ends must be after Starts.')
    expect(validateEnds('2026-11-25T13:00:00.000Z', { siblingData: { startsAt: '2026-11-25T12:00:00.000Z' } })).toBe(true)
    expect(validateEnds(null, { siblingData: { startsAt: '2026-11-25T12:00:00.000Z' } })).toBe(true)
  })
})
