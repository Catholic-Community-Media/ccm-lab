import { describe, expect, it } from 'vitest'
import { backLink, editorHint, editorHref, editorTitle, parseFrom } from '@/lib/staff/editorNav'
import { TOOLS } from '@/lib/staff/tools'

describe('editor links', () => {
  it('builds editor hrefs that keep the target first (existing links and tests match ?page=<id>)', () => {
    expect(editorHref({ kind: 'page', id: 3 }, 'picker')).toBe('/admin/page-editor?page=3&from=picker')
    expect(editorHref({ kind: 'show', id: 5 }, 'shows')).toBe('/admin/page-editor?show=5&from=shows')
    expect(editorHref({ kind: 'footerTop' }, 'home')).toBe('/admin/page-editor?zone=footer-top&from=home')
    expect(TOOLS.announcement.href).toBe(editorHref({ kind: 'footerTop' }, 'home'))
  })
  it('accepts only known from values (default Home)', () => {
    expect(parseFrom('picker')).toBe('picker')
    expect(parseFrom('https://evil.example')).toBe('home')
    expect(parseFrom(undefined)).toBe('home')
    expect(parseFrom(['board'])).toBe('home')
  })
  it('Back returns to where the user came from, never anywhere else', () => {
    const page = { kind: 'page', id: 3 } as const
    const show = { kind: 'show', id: 5 } as const
    expect(backLink('home', page, '/our-story')).toEqual({ href: '/admin', label: 'Back to Home' })
    expect(backLink('picker', page, null)).toEqual({ href: '/admin/pages-picker', label: 'Back to Page editor' })
    expect(backLink('board', page, null)).toEqual({ href: '/admin/site', label: 'Back to Menu & pages' })
    expect(backLink('shows', show, null)).toEqual({ href: '/admin/show-pages', label: 'Back to Show pages' })
    expect(backLink('form', page, null)).toEqual({ href: '/admin/collections/pages/3', label: 'Back to the page settings' })
    expect(backLink('form', show, null)).toEqual({ href: '/admin/collections/shows/5', label: 'Back to the show settings' })
    expect(backLink('form', { kind: 'footerTop' }, '/')).toEqual({ href: '/admin', label: 'Back to Home' })
    expect(backLink('public', page, '/our-story')).toEqual({ href: '/our-story', label: 'Back to the page' })
    expect(backLink('public', page, null)).toEqual({ href: '/admin', label: 'Back to Home' })
  })
  it('names what is being edited, with the right hint', () => {
    expect(editorTitle({ kind: 'page', id: 3 }, 'Our Story')).toBe('Page · Our Story')
    expect(editorTitle({ kind: 'show', id: 5 }, 'Wake Up!')).toBe('Show page · Wake Up!')
    expect(editorTitle({ kind: 'footerTop' }, '')).toBe('Announcement bar')
    expect(editorHint({ kind: 'page', id: 3 })).toBe('Changes go live when you Publish. Save draft keeps them private.')
    expect(editorHint({ kind: 'show', id: 5 })).toBe('Changes go live when you Publish.')
    expect(editorHint({ kind: 'footerTop' })).toBe('Changes go live when you Publish.')
  })
})
