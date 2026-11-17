import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CardsBlock } from '@/blocks/Cards'
import { HeadlineBlock } from '@/blocks/Headline'
import { validateLayout } from '@/lib/blocks/layout'
import { BLOCK_TYPES, ITEM_PROPS, MEDIA_PROPS, NUMBER_PROPS, STRING_PROPS } from '@/lib/blocks/schema'
import { contrastRatio } from '@/styles/contrast'

const image = { id: 1, url: '/media/a.png', alt: 'A', width: 400, height: 300, filename: 'a.png', mimeType: 'image/png' }
const headline = (p: Parameters<typeof HeadlineBlock>[0]) => renderToStaticMarkup(createElement(HeadlineBlock, p))
const cards = (p: Parameters<typeof CardsBlock>[0]) => renderToStaticMarkup(createElement(CardsBlock, p))

describe('HeadlineBlock', () => {
  it('renders a full-width banner: image, an h2 title, a line, and a gold button with a usable link', () => {
    const out = headline({ image, title: 'Welcome', subtitle: 'Join us', buttonLabel: 'Visit', buttonHref: '/visit', height: 'tall', align: 'center' })
    expect(out).toContain('blk--full')
    expect(out).toContain('blk-headline--tall blk-headline--center')
    expect(out).toContain('<img class="blk-headline__img" src="/media/a.png" alt=""')
    expect(out).toContain('<h2>Welcome</h2>')
    expect(out).toContain('<p>Join us</p>')
    expect(out).toContain('<a class="btn btn--give" href="/visit">Visit</a>')
  })
  it('defaults to short and left; drops a button with an unusable link; unknown choices fall back', () => {
    const out = headline({ image, title: 'T', buttonLabel: 'Go', buttonHref: 'give', height: 'huge' as never })
    expect(out).toContain('blk-headline--short blk-headline--left')
    expect(out).not.toContain('<a ')
  })
  it('shows nothing publicly with no image and no title; the editor warns in order (image, then title)', () => {
    expect(headline({ image: null, title: '' })).toBe('')
    expect(headline({ image: null, title: 'Only text' })).toContain('<h2>Only text</h2>')
    expect(headline({ image: null, title: 'T', editing: true })).toContain('Choose or upload an image.')
    expect(headline({ image, title: '', editing: true })).toContain('Add a title.')
  })
  it('reads the title out of the editor’s inline text element, so the empty-title warning still works', () => {
    const inline = (value: string) => createElement('span', { value })
    expect(headline({ image, title: inline('Hi'), editing: true })).not.toContain('Add a title.')
    expect(headline({ image, title: inline(''), editing: true })).toContain('Add a title.')
  })
  it('the veil keeps white text at 4.5:1 or better even over a pure white picture', () => {
    const css = readFileSync('src/blocks/blocks.css', 'utf8')
    const m = /\.blk-headline::before \{[^}]*background: rgb\((\d+) (\d+) (\d+) \/ \.(\d+)\)/.exec(css)!
    const a = Number(`0.${m[4]}`)
    const hex = [m[1], m[2], m[3]].map((c) => Math.round(Number(c) * a + 255 * (1 - a)).toString(16).padStart(2, '0')).join('')
    expect(contrastRatio('#ffffff', `#${hex}`)).toBeGreaterThanOrEqual(4.5)
    expect(/\.blk-headline \{[^}]*background: #1f2f66/.test(css)).toBe(true) // no picture: white on navy
  })
})

describe('CardsBlock', () => {
  const card = (o: object = {}) => ({ image, title: 'Card', text: 'Words', href: '/a', linkLabel: 'Learn more', ...o })
  it('renders equal cards in a list at Wide; the count picks the class; a linked card is one <a> with an h3', () => {
    const out = cards({ items: [card(), card({ title: 'Two' }), card({ title: 'Three' })], style: 'images' })
    expect(out).toContain('blk--wide')
    expect(out).toContain('blk-cards--3')
    expect(out.match(/<a /g)).toHaveLength(3)
    expect(out).toContain('<h3 class="blk-card__title">Card</h3>')
    expect(out).toContain('<img class="blk-card__img" src="/media/a.png" alt="A"')
    expect(out).toContain('Learn more')
  })
  it('Text only leaves the pictures out; a card without a link is not an <a> and has no link words', () => {
    const out = cards({ items: [card({ href: '' }), card()], style: 'text' })
    expect(out).not.toContain('<img')
    expect(out.match(/<a /g)).toHaveLength(1)
    expect(out.match(/Learn more/g)).toHaveLength(1)
    expect(out).toContain('blk-cards--2 blk-cards--text')
  })
  it('the “at least two cards” note counts the cards that show, not blank ones', () => {
    expect(cards({ items: [card(), { title: '', text: '', image: null }], editing: true })).toContain('at least two cards')
    expect(cards({ items: [card(), card()], editing: true })).not.toContain('at least two cards')
  })
  it('an unusable link makes a plain card; empty cards are dropped; nothing publicly when there are none', () => {
    expect(cards({ items: [card({ href: 'about' })] })).not.toContain('<a ')
    expect(cards({ items: [{ title: '', text: '', image: null }] })).toBe('')
    expect(cards({ items: [card()], editing: true })).toContain('at least two cards')
  })
})

describe('Headline and Cards validation', () => {
  const L = (...content: unknown[]) => ({ root: { props: {} }, content, zones: {} })
  const head = (o: object = {}) => ({ type: 'Headline', props: { id: 'h', image: null, title: 'T', height: 'short', align: 'left', ...o } })
  const cds = (o: object = {}) => ({ type: 'Cards', props: { id: 'k', style: 'images', items: [{ title: 'A', text: 'x', href: '/a', linkLabel: 'L', image: null }, { title: 'B' }], ...o } })
  it('are known modules and a good layout passes', () => {
    expect(BLOCK_TYPES).toContain('Headline')
    expect(BLOCK_TYPES).toContain('Cards')
    expect(validateLayout(L(head({ image }), cds()))).toMatchObject({ ok: true })
  })
  it('refuse fixed choices outside their set', () => {
    expect(validateLayout(L(head({ height: 'giant' })))).toMatchObject({ ok: false })
    expect(validateLayout(L(head({ align: 'right' })))).toMatchObject({ ok: false })
    expect(validateLayout(L(cds({ style: 'grid' })))).toMatchObject({ ok: false })
    expect(validateLayout(L({ type: 'LatestVideos', props: { id: 'v', count: 5 } }))).toMatchObject({ ok: false })
  })
  it('refuse Headline and Cards inside a column', () => {
    const inCol = (b: unknown) => L({ type: 'Columns', props: { id: 'c', layout: 'equal', col1: [b], col2: [], col3: [], width: 'wide' } })
    expect(validateLayout(inCol(head()))).toMatchObject({ ok: false, error: expect.stringMatching(/can’t hold a “Headline”/) })
    expect(validateLayout(inCol(cds()))).toMatchObject({ ok: false, error: expect.stringMatching(/can’t hold a “Cards”/) })
  })
  it('refuse more than four cards, or items that are not objects / not an array', () => {
    const five = Array.from({ length: 5 }, (_, i) => ({ title: `C${i}` }))
    expect(validateLayout(L(cds({ items: five })))).toMatchObject({ ok: false })
    expect(validateLayout(L(cds({ items: 'nope' })))).toMatchObject({ ok: false })
    expect(validateLayout(L(cds({ items: ['x', 'y'] })))).toMatchObject({ ok: false })
  })
})

describe('every plain-text prop must be a string (an object would crash the server render)', () => {
  const evil = { a: 1 }
  const base = { id: 'x' }
  const refused = (type: string, props: object) => validateLayout({ root: { props: {} }, content: [{ type, props: { ...base, ...props } }], zones: {} })
  it('top-level text props of every module', () => {
    const all = Object.entries(STRING_PROPS)
    expect(all.map(([t]) => t).sort()).toEqual(expect.arrayContaining(['Links', 'Documents', 'People', 'LatestVideos', 'Donate', 'YouTube', 'Vimeo', 'GoogleMap', 'Embed', 'Headline']))
    for (const [type, props] of all) {
      for (const p of props) {
        expect(refused(type, { [p]: evil }), `${type}.${p} object`).toMatchObject({ ok: false })
        expect(refused(type, { [p]: ['x'] }), `${type}.${p} array`).toMatchObject({ ok: false })
        expect(refused(type, { [p]: 'ok' }), `${type}.${p} string`).toMatchObject({ ok: true })
      }
    }
  })
  it('null (or absent) text props are accepted and stored as absent, so renderers never see null', () => {
    for (const [type, props] of Object.entries(STRING_PROPS)) {
      for (const p of props) {
        const r = refused(type, { [p]: null })
        expect(r, `${type}.${p} null`).toMatchObject({ ok: true })
        expect(r.ok && p in r.layout.content[0].props, `${type}.${p} dropped`).toBe(false)
      }
    }
  })
  it('Embed html is left as it was (an admin-only string, checked by the Embed guard)', () => {
    expect(refused('Embed', { html: '<b>x</b>' })).toMatchObject({ ok: true })
  })
  it('array item fields of Buttons, Links, Documents and Cards', () => {
    for (const [type, byProp] of Object.entries(ITEM_PROPS)) {
      for (const [prop, spec] of Object.entries(byProp)) {
        for (const f of spec.strings) {
          expect(refused(type, { [prop]: [{ [f]: evil }] }), `${type}.${prop}[].${f}`).toMatchObject({ ok: false })
          expect(refused(type, { [prop]: [{ [f]: 'ok' }] }), `${type}.${prop}[].${f} ok`).toMatchObject({ ok: true })
        }
        for (const f of spec.media ?? []) {
          expect(refused(type, { [prop]: [{ [f]: { url: evil } }] }), `${type}.${prop}[].${f}.url`).toMatchObject({ ok: false })
          expect(refused(type, { [prop]: [{ [f]: { url: '/a.png', filename: evil } }] })).toMatchObject({ ok: false })
        }
        expect(refused(type, { [prop]: { 0: { label: 'x' } } }), `${type}.${prop} not an array`).toMatchObject({ ok: false })
      }
    }
    expect(refused('Buttons', { items: [{ label: 'x', style: 'huge' }] })).toMatchObject({ ok: false })
    expect(refused('Buttons', { items: Array.from({ length: 5 }, () => ({ label: 'x' })) })).toMatchObject({ ok: false })
  })
  it('picked media: url, alt, filename strings and width/height numbers', () => {
    for (const [type, props] of Object.entries(MEDIA_PROPS)) {
      for (const p of props) {
        expect(refused(type, { [p]: image })).toMatchObject({ ok: true })
        expect(refused(type, { [p]: null })).toMatchObject({ ok: true })
        expect(refused(type, { [p]: { ...image, alt: evil } }), `${type}.${p}.alt`).toMatchObject({ ok: false })
        expect(refused(type, { [p]: { ...image, url: evil } }), `${type}.${p}.url`).toMatchObject({ ok: false })
        expect(refused(type, { [p]: { ...image, width: '400' } }), `${type}.${p}.width`).toMatchObject({ ok: false })
        expect(refused(type, { [p]: 'x.png' }), `${type}.${p} string`).toMatchObject({ ok: false })
      }
    }
  })
  it('number props must be numbers within their field min and max', () => {
    for (const [type, byProp] of Object.entries(NUMBER_PROPS)) {
      for (const [p, [min, max]] of Object.entries(byProp)) {
        expect(refused(type, { [p]: min }), `${type}.${p} min`).toMatchObject({ ok: true })
        expect(refused(type, { [p]: max }), `${type}.${p} max`).toMatchObject({ ok: true })
        for (const bad of [min - 1, max + 1, '600', evil, NaN]) expect(refused(type, { [p]: bad }), `${type}.${p}=${JSON.stringify(bad)}`).toMatchObject({ ok: false })
      }
    }
  })
})
