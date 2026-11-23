import { describe, expect, it } from 'vitest'
import { shareLinks } from '@/lib/share'
describe('shareLinks', () => {
  it('plain, URL-encoded links; no scripts', () => {
    expect(shareLinks('https://ccm.org/news/a b', 'Mass & more')).toEqual({
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fccm.org%2Fnews%2Fa%20b',
      x: 'https://x.com/intent/post?url=https%3A%2F%2Fccm.org%2Fnews%2Fa%20b&text=Mass%20%26%20more',
      email: 'mailto:?subject=Mass%20%26%20more&body=https%3A%2F%2Fccm.org%2Fnews%2Fa%20b',
    })
  })
})
