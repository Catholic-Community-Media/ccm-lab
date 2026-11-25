import { describe, expect, it } from 'vitest'
import { ANNOUNCEMENT_ICONS, isAnnouncementIcon } from '@/lib/announcement/iconOptions'
import { announcementKey, announcementVisible, pledgeShowing } from '@/lib/announcement/visible'
import { toAnnouncementPublic } from '@/lib/announcement/toPublic'
import { textToLexical } from '@/lib/richText/textToLexical'

const t = (iso: string) => Date.parse(iso)
const base = { startsAt: null, endsAt: null, hideDuringPledge: true, key: 'k1' }
const ctx = { now: t('2026-11-25T15:00:00Z'), pledgeShowing: false, dismissedKey: null }

describe('announcementVisible', () => {
  it('shows with no window, no pledge, not dismissed', () => expect(announcementVisible(base, ctx)).toBe(true))
  it('respects Starts (inclusive) and Ends (exclusive)', () => {
    const w = { ...base, startsAt: '2026-11-25T14:00:00.000Z', endsAt: '2026-11-25T16:00:00.000Z' }
    expect(announcementVisible(w, { ...ctx, now: t('2026-11-25T13:59:00Z') })).toBe(false)
    expect(announcementVisible(w, { ...ctx, now: t('2026-11-25T14:00:00Z') })).toBe(true)
    expect(announcementVisible(w, { ...ctx, now: t('2026-11-25T16:00:00Z') })).toBe(false)
  })
  it('hides during a pledge drive only when asked to', () => {
    expect(announcementVisible(base, { ...ctx, pledgeShowing: true })).toBe(false)
    expect(announcementVisible({ ...base, hideDuringPledge: false }, { ...ctx, pledgeShowing: true })).toBe(true)
  })
  it('stays hidden for the dismissed key only', () => {
    expect(announcementVisible(base, { ...ctx, dismissedKey: 'k1' })).toBe(false)
    expect(announcementVisible(base, { ...ctx, dismissedKey: 'old' })).toBe(true)
  })
})

describe('announcementKey / pledgeShowing', () => {
  it('changes when text, icon or tone change', () => {
    const k = announcementKey(textToLexical('A'), 'info', 'info')
    expect(announcementKey(textToLexical('A'), 'info', 'info')).toBe(k)
    expect(announcementKey(textToLexical('B'), 'info', 'info')).not.toBe(k)
    expect(announcementKey(textToLexical('A'), 'bell', 'info')).not.toBe(k)
    expect(announcementKey(textToLexical('A'), 'info', 'urgent')).not.toBe(k)
  })
  it('pledge banner shows for any state but off', () => {
    expect(pledgeShowing({ state: 'live', drive: {} })).toBe(true)
    expect(pledgeShowing({ state: 'ended', drive: {} })).toBe(true)
    expect(pledgeShowing({ state: 'off', drive: {} })).toBe(false)
    expect(pledgeShowing(null)).toBe(false)
  })
})

describe('icons', () => {
  it('has None plus the 14 curated icons, in order', () => {
    expect(ANNOUNCEMENT_ICONS.map((i) => i.value)).toEqual(['none', 'info', 'alert', 'calendar', 'clock', 'radio', 'watch', 'mic', 'heart', 'church', 'weather', 'megaphone', 'bell', 'phone', 'celebrate'])
    expect(isAnnouncementIcon('bell')).toBe(true)
    expect(isAnnouncementIcon('rocket')).toBe(false)
  })
})

describe('toAnnouncementPublic', () => {
  const g = { enabled: true, text: textToLexical('Office closed Friday.'), icon: 'calendar', tone: 'urgent', startsAt: null, endsAt: '2026-11-28T06:00:00.000Z', hideDuringPledge: false }
  it('builds the public payload', () => {
    expect(toAnnouncementPublic(g)).toMatchObject({ html: '<p>Office closed Friday.</p>', icon: 'calendar', tone: 'urgent', season: null, startsAt: null, endsAt: '2026-11-28T06:00:00.000Z', hideDuringPledge: false })
  })
  it('is null when off or empty; unknown icon/tone fall back', () => {
    expect(toAnnouncementPublic({ ...g, enabled: false })).toBeNull()
    expect(toAnnouncementPublic({ ...g, text: textToLexical(' ') })).toBeNull()
    expect(toAnnouncementPublic({ ...g, icon: 'rocket', tone: 'x' })).toMatchObject({ icon: 'none', tone: 'info', season: null })
    expect(toAnnouncementPublic(null)).toBeNull()
  })
})

describe('styles', () => {
  const g = { enabled: true, text: textToLexical('Advent Lessons and Carols'), icon: 'none', tone: 'info' }
  it('brand fills: Info, Urgent, Gold', () => {
    for (const tone of ['info', 'urgent', 'gold']) expect(toAnnouncementPublic({ ...g, tone })).toMatchObject({ tone, season: null })
  })
  it('Violet, Rose and Green are liturgical colors', () => {
    for (const c of ['violet', 'rose', 'green']) expect(toAnnouncementPublic({ ...g, tone: c })).toMatchObject({ tone: 'season', season: c })
  })
  it("Today's liturgical color follows the calendar, and falls back to Info when the day is unknown", () => {
    expect(toAnnouncementPublic({ ...g, tone: 'liturgical' }, 'rose')).toMatchObject({ tone: 'season', season: 'rose' })
    expect(toAnnouncementPublic({ ...g, tone: 'liturgical' }, 'white')).toMatchObject({ tone: 'season', season: 'white' })
    expect(toAnnouncementPublic({ ...g, tone: 'liturgical' }, null)).toMatchObject({ tone: 'info', season: null })
  })
  it('the dismiss key follows the chosen style, not the day, so a reader who closed it is not shown it again at midnight', () => {
    expect(toAnnouncementPublic({ ...g, tone: 'liturgical' }, 'violet')!.key).toBe(toAnnouncementPublic({ ...g, tone: 'liturgical' }, 'rose')!.key)
  })
})
