import { describe, expect, it } from 'vitest'
import { mapsEmbed, vimeoEmbed, youtubeEmbed, youtubePlaylistId, zeffyEmbed } from '@/lib/blocks/embeds'

describe('embed URL parsers', () => {
  it('YouTube: watch, short, embed links and bare ids', () => {
    for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ'])
      expect(youtubeEmbed(u), u).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(youtubeEmbed('https://evil.example/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubeEmbed('nope')).toBeNull()
  })
  it('YouTube playlists: a playlist link (or a video inside a playlist) plays the playlist', () => {
    const list = 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'
    expect(youtubeEmbed(`https://www.youtube.com/playlist?list=${list}`)).toBe(`https://www.youtube-nocookie.com/embed/videoseries?list=${list}`)
    expect(youtubeEmbed(`https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${list}`)).toBe(`https://www.youtube-nocookie.com/embed/videoseries?list=${list}`)
    expect(youtubePlaylistId(`https://www.youtube.com/playlist?list=${list}`)).toBe(list)
    expect(youtubePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubePlaylistId('https://evil.example/playlist?list=PLabc')).toBeNull()
  })
  it('Vimeo: page and player links', () => {
    expect(vimeoEmbed('https://vimeo.com/76979871')).toBe('https://player.vimeo.com/video/76979871')
    expect(vimeoEmbed('https://player.vimeo.com/video/76979871')).toBe('https://player.vimeo.com/video/76979871')
    expect(vimeoEmbed('https://vimeo.com/channels/x')).toBeNull()
  })
  it('Maps: an address or an embed link', () => {
    expect(mapsEmbed('11924 Sunray Ave, Baton Rouge, LA')).toBe('https://www.google.com/maps?q=11924%20Sunray%20Ave%2C%20Baton%20Rouge%2C%20LA&output=embed')
    expect(mapsEmbed('https://www.google.com/maps/embed?pb=!1m18')).toBe('https://www.google.com/maps/embed?pb=!1m18')
    expect(mapsEmbed('')).toBeNull()
  })
  it('Zeffy: donation form links become embed links', () => {
    expect(zeffyEmbed('https://www.zeffy.com/en-US/donation-form/give-to-ccm')).toBe('https://www.zeffy.com/embed/donation-form/give-to-ccm')
    expect(zeffyEmbed('https://www.zeffy.com/embed/donation-form/give-to-ccm')).toBe('https://www.zeffy.com/embed/donation-form/give-to-ccm')
    expect(zeffyEmbed('https://evil.example/donation-form/x')).toBeNull()
  })
})
