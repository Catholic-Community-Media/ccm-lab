import { describe, expect, it } from 'vitest'
import { ATTENTION_MAX, buildNeedsAttention, changesThisWeek, ewtnFailed, type OneOff } from '@/lib/staff/attention'
import { chipFor, pageStatuses, type PageStatus } from '@/lib/staff/pageStatus'
import { buildRecentlyEdited, editedText, lastEditByTarget } from '@/lib/staff/recent'
import { dayLabel, firstNameOf, relativeTime } from '@/lib/staff/time'
import { canUse, homeTiles } from '@/lib/staff/tools'
import type { EditLogRow } from '@/lib/editLog/record'

const NOW = Date.parse('2026-11-16T18:00:00.000Z')
const ago = (h: number) => new Date(NOW - h * 3_600_000).toISOString()
const TODAY = '2026-11-16'
const page = (p: Partial<PageStatus> & { id: number }): PageStatus => ({ name: `Page ${p.id}`, url: `p${p.id}`, state: 'inMenu', published: true, draftChanges: false, updatedAt: ago(48), ...p })

describe('time helpers', () => {
  it('relative time', () => {
    expect(relativeTime(ago(0), NOW)).toBe('just now')
    expect(relativeTime(ago(0.5), NOW)).toBe('30 min ago')
    expect(relativeTime(ago(2), NOW)).toBe('2 h ago')
    expect(relativeTime(ago(30), NOW)).toBe('yesterday')
    expect(relativeTime(ago(24 * 5), NOW)).toBe('5 days ago')
  })
  it('first name, falling back to the email name', () => {
    expect(firstNameOf({ name: 'Andy Smith', email: 'a@x.org' })).toBe('Andy')
    expect(firstNameOf({ name: ' ', email: 'mary.jones@x.org' })).toBe('Mary')
    expect(firstNameOf(null)).toBe('there')
  })
  it('day labels', () => {
    expect(dayLabel('2026-11-20')).toBe('Fri, Nov 20')
  })
})

describe('page status', () => {
  it('joins the latest version with the live document', () => {
    const latest = [
      { id: 1, name: 'A', url: 'a', state: 'inMenu', _status: 'draft', updatedAt: ago(1) },
      { id: 2, name: 'B', url: 'b', state: 'off', _status: 'draft', updatedAt: ago(1) },
      { id: 3, name: 'C', url: 'c', state: 'hidden', _status: 'published', updatedAt: ago(1) },
    ]
    const live = [{ id: 1, _status: 'published' }, { id: 2, _status: 'draft' }, { id: 3, _status: 'published' }]
    expect(pageStatuses(latest, live).map((p) => [p.id, p.published, p.draftChanges])).toEqual([[1, true, true], [2, false, false], [3, true, false]])
  })
  it('chips', () => {
    expect(chipFor({ state: 'inMenu', published: true, draftChanges: false })).toEqual({ label: 'Live', tone: 'live' })
    expect(chipFor({ state: 'inMenu', published: true, draftChanges: true })).toEqual({ label: 'Live · draft changes', tone: 'draft' })
    expect(chipFor({ state: 'hidden', published: true, draftChanges: false })).toEqual({ label: 'Hidden', tone: 'hidden' })
    expect(chipFor({ state: 'hidden', published: true, draftChanges: true })).toEqual({ label: 'Hidden · draft changes', tone: 'draft' })
    expect(chipFor({ state: 'off', published: true, draftChanges: true })).toEqual({ label: 'Off', tone: 'off' })
    expect(chipFor({ state: 'inMenu', published: false, draftChanges: false })).toEqual({ label: 'Not published yet', tone: 'draft' })
  })
})

describe('Needs attention', () => {
  const oneOff = (id: number, date: string, endDate?: string): OneOff => ({ id, title: `Special ${id}`, date: `${date}T00:00:00.000Z`, endDate: endDate ? `${endDate}T00:00:00.000Z` : null })
  const failed = { importedAt: ago(30), lastAttemptAt: ago(2), lastError: 'HTTP 500' }

  it('lists the four rules in order, newest/soonest first within each', () => {
    const rows = buildNeedsAttention({
      pages: [
        page({ id: 1, name: 'Older draft', draftChanges: true, updatedAt: ago(5) }),
        page({ id: 2, name: 'Newer draft', draftChanges: true, updatedAt: ago(1) }),
        page({ id: 3, name: 'Fresh off', state: 'off', updatedAt: ago(24 * 3) }),
        page({ id: 4, name: 'Stale off', state: 'off', updatedAt: ago(24 * 20) }),
        page({ id: 5, name: 'Off with draft', state: 'off', draftChanges: true, updatedAt: ago(3) }),
      ],
      oneOffs: [oneOff(9, '2026-11-20'), oneOff(8, '2026-11-10', '2026-11-18'), oneOff(7, '2026-11-30'), oneOff(6, '2026-11-01', '2026-11-05')],
      ewtn: failed, today: TODAY, now: NOW,
    })
    expect(rows.map((r) => r.title)).toEqual([
      'The EWTN import failed', // always first: it affects the whole schedule
      'Newer draft — unpublished changes',
      'Off with draft — unpublished changes',
      'Older draft — unpublished changes',
      'Fresh off is Off',
      'Special 8 — ends Wed, Nov 18',
      // capped at ATTENTION_MAX; Special 9 falls off
    ])
    expect(rows).toHaveLength(ATTENTION_MAX)
    expect(rows[1].href).toBe('/admin/page-editor?page=2&from=home')
    expect(rows[5].href).toBe('/admin/collections/scheduleOverrides/8')
  })
  it('shows a failed EWTN import with its error and links to the import', () => {
    const rows = buildNeedsAttention({ pages: [], oneOffs: [], ewtn: failed, today: TODAY, now: NOW })
    expect(rows).toEqual([{ key: 'ewtn', title: 'The EWTN import failed', detail: 'HTTP 500', href: '/admin/globals/ewtnSchedule' }])
  })
  it('is empty when all is well', () => {
    expect(buildNeedsAttention({ pages: [page({ id: 1 })], oneOffs: [], ewtn: { importedAt: ago(2), lastAttemptAt: ago(2), lastError: null }, today: TODAY, now: NOW })).toEqual([])
  })
  it('EWTN failed only when the last attempt failed', () => {
    expect(ewtnFailed(failed)).toBe(true)
    expect(ewtnFailed({ importedAt: ago(1), lastAttemptAt: ago(1), lastError: null })).toBe(false)
    expect(ewtnFailed({ importedAt: null, lastAttemptAt: ago(1), lastError: 'x' })).toBe(true)
  })
  it('counts special programming this week (any overlap with today … today+6)', () => {
    expect(changesThisWeek([oneOff(1, '2026-11-16'), oneOff(2, '2026-11-22'), oneOff(3, '2026-11-23'), oneOff(4, '2026-11-01', '2026-11-16'), oneOff(5, '2026-11-01', '2026-11-15')], TODAY)).toBe(3)
  })
  it('lists hidden shows created in the last 30 days: EWTN stubs as "New EWTN program", others as "Show page not filled in yet"', () => {
    const now = Date.parse('2026-11-17T18:00:00Z')
    const rows = buildNeedsAttention({ pages: [], oneOffs: [], ewtn: null, today: '2026-11-17', now, newShows: [
      { id: 1, name: 'Christ is the Answer', producedBy: 'other', createdAt: '2026-11-17T15:00:00Z' },
      { id: 2, name: 'Women of Grace', producedBy: 'ewtn', createdAt: '2026-11-10T08:00:00Z' },
      { id: 3, name: 'Old stub', producedBy: 'ewtn', createdAt: '2026-09-01T08:00:00Z' },
    ] })
    expect(rows.map((r) => [r.title, r.href])).toEqual([
      ['Show page not filled in yet: Christ is the Answer', '/admin/collections/shows/1'],
      ['New EWTN program: Women of Grace', '/admin/collections/shows/2'],
    ])
  })
  it('puts drafts and one-offs before new-show rows, shows at most 2, and adds a "more" row for the rest', () => {
    const now = Date.parse('2026-11-17T18:00:00Z')
    const mk = (id: number, d: string) => ({ id, name: `Stub ${id}`, producedBy: 'ewtn', createdAt: `2026-11-${d}T08:00:00Z` })
    const rows = buildNeedsAttention({
      pages: [page({ id: 3, draftChanges: true, updatedAt: '2026-11-17T10:00:00Z' })],
      oneOffs: [{ id: 9, title: 'Rosary Special', date: '2026-11-18T12:00:00.000Z' }],
      ewtn: null, today: '2026-11-17', now,
      newShows: [mk(1, '12'), mk(2, '15'), mk(3, '14'), mk(4, '13')],
    })
    expect(rows.map((r) => r.key)).toEqual(['draft:3', 'oneoff:9', 'newshow:2', 'newshow:3', 'newshow:more'])
    expect(rows[4]).toEqual({ key: 'newshow:more', title: '2 more new shows to look at', detail: 'Hidden shows added in the last 30 days.', href: '/admin/collections/shows?where[visible][equals]=false' })
  })
})

describe('Recently edited', () => {
  const row = (id: number, p: Partial<EditLogRow>): EditLogRow => ({ id, target: 'page', targetId: 3, label: 'Our Story', action: 'draft', user: 7, createdAt: ago(id), updatedAt: ago(id), ...p })
  it('lists the newest saves with who ("you" for me) and when, linking to the editor', () => {
    const rows = buildRecentlyEdited([
      row(1, { user: { id: 7, name: 'Me Myself' }, action: 'publish' }),
      row(2, { user: { id: 8, name: 'Andy Smith' }, target: 'show', targetId: 5, label: 'Wake Up!', action: 'draft' }),
      row(3, { user: null, target: 'announcement', targetId: null, label: 'Announcement bar', action: 'publish' }),
      row(4, { user: 7, target: 'show', targetId: 6, label: 'Other', action: 'autosave' }),
    ], 7, NOW)
    expect(rows.map((r) => [r.title, r.who, r.verb, r.when, r.href])).toEqual([
      ['Our Story', 'you', 'published', '1 h ago', '/admin/page-editor?page=3&from=home'],
      ['Wake Up! (show page)', 'Andy', 'saved a draft', '2 h ago', '/admin/page-editor?show=5&from=home'],
      ['Announcement bar', 'someone', 'published', '3 h ago', '/admin/page-editor?zone=footer-top&from=home'],
      ['Other (show page)', 'you', 'autosaved', '4 h ago', '/admin/page-editor?show=6&from=home'],
    ])
    expect(buildRecentlyEdited(Array.from({ length: 12 }, (_, i) => row(i + 1, { targetId: i + 1 })), 7, NOW)).toHaveLength(8)
  })
  it('shows each item once, with its latest action and author', () => {
    const rows = buildRecentlyEdited([
      row(1, { user: 7, action: 'publish' }),
      row(2, { user: { id: 8, name: 'Andy Smith' }, action: 'draft' }),
      row(3, { user: 7, action: 'autosave' }),
      row(4, { user: 7, target: 'show', targetId: 5, label: 'Wake Up!', action: 'draft' }),
    ], 7, NOW)
    expect(rows.map((r) => [r.title, r.who, r.verb])).toEqual([['Our Story', 'you', 'published'], ['Wake Up! (show page)', 'you', 'saved a draft']])
  })
  it('knows the last edit per target, and words it', () => {
    const m = lastEditByTarget([row(1, { user: { id: 8, name: 'Andy' } }), row(2, { user: 7 })], 7)
    expect(m.get('page:3')).toEqual({ at: ago(1), by: 'Andy' })
    expect(editedText(m.get('page:3'), null, NOW)).toBe('edited 1 h ago by Andy')
    expect(editedText(undefined, ago(2), NOW)).toBe('edited 2 h ago')
    expect(editedText(undefined, null, NOW)).toBe('')
  })
})

describe('tiles and tools', () => {
  it('editors get the main tiles with live hints; admins also get the Admin group; events get the Events calendar and Photos & files', () => {
    const ed = homeTiles('editor', { announcementOn: true, changesThisWeek: 2 })
    expect(ed.primary?.label).toBe('Change a page →')
    expect(ed.main.map((t) => [t.label, t.badge])).toEqual([['Schedule', '2 special programs this week'], ['Menu & pages', undefined], ['Show pages', undefined], ['Announcement bar', 'On'], ['Events calendar', undefined], ['News stories', undefined], ['Pledge drive', undefined]])
    expect(ed.small.map((t) => t.label)).toEqual(['Staff list', 'Photos & files'])
    expect(ed.admin).toEqual([])
    expect(homeTiles('editor', { announcementOn: false, changesThisWeek: 1 }).main.map((t) => t.badge)).toEqual(['1 special program this week', undefined, undefined, 'Off', undefined, undefined, undefined])
    expect(homeTiles('admin', { announcementOn: false, changesThisWeek: 0 }).admin.map((t) => t.label)).toEqual(['Users', 'Site settings', 'Radio markets & streams', 'Lab status', 'Networks', 'Episodes', 'Pages', 'Menu links', 'System pages'])
    const ev = homeTiles('events', { announcementOn: true, changesThisWeek: 3 })
    expect([ev.primary, ev.main.map((t) => t.label), ev.small.map((t) => t.label), ev.admin]).toEqual([null, ['Events calendar', 'News stories'], ['Photos & files'], []])
    expect(homeTiles('volunteer', { announcementOn: false, changesThisWeek: 0 }, { pledgeAccess: true }).main.map((t) => t.label)).toEqual(['Pledge drive'])
  })
  it('roles', () => {
    expect(canUse('editor', 'menuPages')).toBe(true)
    expect(canUse('editor', 'users')).toBe(false)
    expect(canUse('volunteer', 'photos')).toBe(true)
    expect(canUse(null, 'home')).toBe(false)
  })
})

describe('form rows', () => {
  const base = { pages: [], oneOffs: [], ewtn: null, today: '2026-11-17', now: Date.parse('2026-11-17T18:00:00Z') }
  it('failed emails come right after a failed EWTN import, then forms without recipients', () => {
    const rows = buildNeedsAttention({ ...base, ewtn: { lastError: 'x', lastAttemptAt: '2026-11-17T08:00:00Z', importedAt: '2026-11-16T08:00:00Z' },
      forms: { failed: [{ id: 123, formId: 7, formTitle: 'Underwriting inquiry', createdAt: '2026-11-17T15:00:00Z' }], noRecipients: [{ id: 8, title: 'General inquiry' }] } })
    expect(rows.map((r) => r.key)).toEqual(['ewtn', 'formfail:123', 'formnorecip:8'])
    expect(rows[1]).toEqual({ key: 'formfail:123', title: 'Form email failed: Underwriting inquiry #123', detail: 'Nobody was emailed about this one — open it to follow up.', href: '/admin/forms/responses?form=7&open=123' })
    expect(rows[2]).toEqual({ key: 'formnorecip:8', title: 'General inquiry has no recipients', detail: 'Submissions are saved but nobody is emailed. Add recipients to the form.', href: '/admin/collections/forms/8' })
  })
})

describe('news attention', () => {
  it('ready stories, and feeds failing for over a day', async () => {
    const { buildNeedsAttention } = await import('@/lib/staff/attention')
    const now = Date.parse('2026-11-18T12:00:00Z')
    const rows = buildNeedsAttention({ pages: [], oneOffs: [], ewtn: null, today: '2026-11-18', now, news: { ready: 2, failingFeeds: [
      { id: 1, name: 'Diocese of Baton Rouge', error: 'HTTP 403 (blocked)', lastSuccessAt: null },
      { id: 2, name: 'EWTN News', error: 'timed out', lastSuccessAt: '2026-11-18T09:00:00Z' },
    ] } })
    expect(rows.map((r) => [r.key, r.title, r.detail])).toEqual([
      ['newsready', '2 news stories ready to review', 'Read them, then publish the ones that are ready.'],
      ['newsfeed:1', 'News feed failing: Diocese of Baton Rouge', 'HTTP 403 (blocked)'],
    ])
  })
})
