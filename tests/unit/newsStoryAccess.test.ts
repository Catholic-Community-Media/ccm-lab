import { describe, expect, it } from 'vitest'
import { allowedStoryStatus, canEditStory } from '@/lib/news/storyAccess'

describe('story access', () => {
  it('writers can draft and mark ready; only editors/admins publish', () => {
    expect(allowedStoryStatus('contributor', 'ready')).toBe(true)
    expect(allowedStoryStatus('contributor', 'published')).toBe(false)
    expect(allowedStoryStatus('events', 'published')).toBe(false)
    expect(allowedStoryStatus('editor', 'published')).toBe(true)
    expect(allowedStoryStatus('volunteer', 'draft')).toBe(false)
  })
  it('writers edit their own unpublished stories; publishers edit all', () => {
    const c = { id: 3, role: 'contributor' }
    expect(canEditStory(c, { status: 'ready', author: 3 })).toBe(true)
    expect(canEditStory(c, { status: 'ready', author: { id: 4 } })).toBe(false)
    expect(canEditStory(c, { status: 'published', author: 3 })).toBe(false)
    expect(canEditStory({ id: 1, role: 'editor' }, { status: 'published', author: 3 })).toBe(true)
  })
})
