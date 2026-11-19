import type { Access, FieldAccess, Where } from 'payload'
import { hasRole } from '@/access/roles'
import { NEWS_PUBLISHERS, NEWS_WRITERS, type StoryStatus } from './types'

type U = { id: number | string; role?: string | null } | null | undefined
const idOf = (v: number | { id: number } | null | undefined) => (v && typeof v === 'object' ? v.id : v)

export function allowedStoryStatus(role: string | null | undefined, next: StoryStatus): boolean {
  if (hasRole({ role }, ...NEWS_PUBLISHERS)) return true
  return hasRole({ role }, ...NEWS_WRITERS) && next !== 'published'
}
export function canEditStory(user: U, s: { status: StoryStatus; author?: number | { id: number } | null }): boolean {
  if (!user) return false
  if (hasRole(user, ...NEWS_PUBLISHERS)) return true
  return hasRole(user, ...NEWS_WRITERS) && s.status !== 'published' && String(idOf(s.author)) === String(user.id)
}
export const isNewsWriter: Access = ({ req }) => hasRole(req.user as U, ...NEWS_WRITERS)
export const isNewsPublisher: Access = ({ req }) => hasRole(req.user as U, ...NEWS_PUBLISHERS)
export const publisherField: FieldAccess = ({ req }) => hasRole(req.user as U, ...NEWS_PUBLISHERS)
/** Publishers: all; writers: own unpublished (as a Where). */
export const storyUpdate: Access = ({ req }) => {
  const u = req.user as U
  if (hasRole(u, ...NEWS_PUBLISHERS)) return true
  if (!hasRole(u, ...NEWS_WRITERS)) return false
  return { and: [{ author: { equals: u!.id } }, { status: { not_equals: 'published' } }] } as Where
}
/** Public: published stories whose publishAt is empty or past; writers: everything. */
export const storyRead: Access = ({ req }) => {
  if (hasRole(req.user as U, ...NEWS_WRITERS)) return true
  const now = new Date().toISOString()
  return { and: [{ status: { equals: 'published' } }, { or: [{ publishAt: { exists: false } }, { publishAt: { less_than_equal: now } }] }] } as Where
}
