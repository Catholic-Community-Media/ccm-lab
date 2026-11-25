import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EmbedFacade } from '@/components/EmbedFacade'
import { hydrateLayout, playlistIds, vimeoIds } from '@/lib/blocks/hydrate'
import { describe, expect, it } from 'vitest'
import { vimeoId, videoPoster, youtubeThumbs, youtubeVideoId } from '@/lib/blocks/posters'

const T = (id: string) => [`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/sddefault.jpg`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`]

describe('video posters', () => {
  it('finds the video in any YouTube link, preferring the video over its playlist', () => {
    for (const u of ['dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabcdefghij', 'https://m.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'])
      expect(youtubeVideoId(u), u).toBe('dQw4w9WgXcQ')
    expect(youtubeVideoId('https://www.youtube.com/playlist?list=PLabcdefghij')).toBeNull()
    expect(youtubeThumbs('dQw4w9WgXcQ')).toEqual(T('dQw4w9WgXcQ'))
  })
  it('a video uses its own frame; a playlist its newest video; Vimeo its looked-up thumbnail; else none', () => {
    const ctx = { videos: { PLabcdefghij: [{ videoId: 'aaaaaaaaaaa', title: '', publishedAt: '', thumbnail: '' }] }, vimeo: { '76979871': 'https://i.vimeocdn.com/video/1.jpg' } }
    expect(videoPoster('youtube', 'https://youtu.be/dQw4w9WgXcQ', ctx)).toEqual(T('dQw4w9WgXcQ'))
    expect(videoPoster('youtube', 'https://www.youtube.com/playlist?list=PLabcdefghij', ctx)).toEqual(T('aaaaaaaaaaa'))
    expect(videoPoster('youtube', 'https://www.youtube.com/playlist?list=PLzzzzzzzzzz', ctx)).toEqual([])
    expect(videoPoster('vimeo', 'https://vimeo.com/76979871', ctx)).toEqual(['https://i.vimeocdn.com/video/1.jpg'])
    expect(videoPoster('vimeo', 'https://vimeo.com/1', ctx)).toEqual([])
    expect(vimeoId('https://player.vimeo.com/video/76979871')).toBe('76979871')
  })
})


describe('pages fill in video stills', () => {
  const layout = { root: { props: {} }, content: [
    { type: 'YouTube', props: { id: 'a', url: 'https://youtu.be/dQw4w9WgXcQ' } },
    { type: 'YouTube', props: { id: 'b', url: 'https://www.youtube.com/playlist?list=PLabcdefghij' } },
    { type: 'Vimeo', props: { id: 'c', url: 'https://vimeo.com/76979871' } },
  ] } as never
  it('asks for the playlist and Vimeo lookups it needs, and only those', () => {
    expect(playlistIds(layout)).toEqual(['PLabcdefghij'])
    expect(vimeoIds(layout)).toEqual(['76979871'])
  })
  it('puts each still on its module', () => {
    const out = hydrateLayout(layout, { staff: [], sideNav: null, videos: { PLabcdefghij: [{ videoId: 'aaaaaaaaaaa', title: '', publishedAt: '', thumbnail: '' }] }, vimeo: { '76979871': 'https://i.vimeocdn.com/v.jpg' } }) as unknown as { content: { props: { poster: string[] } }[] }
    expect(out.content.map((b) => b.props.poster[0])).toEqual([T('dQw4w9WgXcQ')[0], T('aaaaaaaaaaa')[0], 'https://i.vimeocdn.com/v.jpg'])
  })
})

describe('EmbedFacade', () => {
  it('shows the still at full strength with the play button; no still = brand fill', () => {
    const html = renderToStaticMarkup(createElement(EmbedFacade, { src: 'x', title: 't', label: 'Play video', poster: T('dQw4w9WgXcQ') }))
    expect(html).toContain('embed__facade--still')
    expect(html).toMatch(/<img[^>]*class="embed__still"[^>]*src="https:\/\/i.ytimg.com\/vi\/dQw4w9WgXcQ\/maxresdefault.jpg"/)
    expect(html).not.toContain('linear-gradient')
    expect(renderToStaticMarkup(createElement(EmbedFacade, { src: 'x', title: 't', label: 'Play video' }))).not.toContain('embed__still')
  })
})
