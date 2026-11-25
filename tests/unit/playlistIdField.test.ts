import { describe, expect, it } from 'vitest'
import { toPlaylistId } from '@/lib/blocks/embeds'
import { normalizePlaylistField, validatePlaylistField } from '@/collections/Shows'
import { toShow } from '@/lib/episodes/toShow'

const ID = 'PLdAeng5vRaznD8feRglv6-Y8K-dTSAlcE'

describe('YouTube playlist field takes a link or an ID', () => {
  it('pulls the ID out of any playlist link, keeps a bare ID, rejects the rest', () => {
    expect(toPlaylistId(`https://youtube.com/playlist?list=${ID}&si=oUeWKIPQxI3lF1q6`)).toBe(ID)
    expect(toPlaylistId(`https://www.youtube.com/watch?v=0ae-9wI0QB8&list=${ID}`)).toBe(ID)
    expect(toPlaylistId(` ${ID} `)).toBe(ID)
    expect(toPlaylistId('https://www.youtube.com/watch?v=0ae-9wI0QB8')).toBeNull()
    expect(toPlaylistId('')).toBeNull()
  })
  it('saves just the ID, and says so when a link has no playlist in it', () => {
    expect(normalizePlaylistField({ value: `https://youtube.com/playlist?list=${ID}&si=x` })).toBe(ID)
    expect(normalizePlaylistField({ value: '' })).toBe('')
    expect(validatePlaylistField(`https://youtube.com/playlist?list=${ID}`)).toBe(true)
    expect(validatePlaylistField('')).toBe(true)
    expect(validatePlaylistField('https://www.youtube.com/watch?v=0ae-9wI0QB8')).toBe('That link has no playlist in it. Open the playlist on YouTube and copy its link (it contains “list=”).')
  })
  it('a link already stored still works (read as its ID)', () => {
    expect(toShow({ id: 1, name: 'Wake Up!', slug: 'wake-up', youtubePlaylistId: `https://youtube.com/playlist?list=${ID}&si=x` }).youtubePlaylistId).toBe(ID)
  })
})
