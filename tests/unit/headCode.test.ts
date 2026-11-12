import { describe, expect, it } from 'vitest'
import { parseHeadCode } from '@/lib/site/headCode'

describe('parseHeadCode', () => {
  it('parses allowed tags', () => {
    const r = parseHeadCode(`<meta name="x" content="1">\n<link rel="preconnect" href="https://a.example">\n<style>.a{color:red}</style>\n<script src="https://b.example/s.js" async></script>\n<script>window.x=1</script>`)
    expect('tags' in r && r.tags).toEqual([
      { tag: 'meta', attrs: { name: 'x', content: '1' } },
      { tag: 'link', attrs: { rel: 'preconnect', href: 'https://a.example' } },
      { tag: 'style', attrs: {}, content: '.a{color:red}' },
      { tag: 'script', attrs: { src: 'https://b.example/s.js', async: '' } },
      { tag: 'script', attrs: {}, content: 'window.x=1' },
    ])
  })
  it('empty is fine', () => expect(parseHeadCode('  ')).toEqual({ tags: [] }))
  it('rejects other tags and stray text', () => {
    expect(parseHeadCode('<iframe src="x"></iframe>')).toEqual({ error: expect.stringMatching(/iframe/) })
    expect(parseHeadCode('hello')).toEqual({ error: expect.stringMatching(/Only <meta>/) })
  })
})
