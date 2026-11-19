import { hasRole } from '@/access/roles'
import { EVENT_STAFF } from './types'

type U = { id: number | string; role?: string | null } | null | undefined
const ownerId = (v: number | { id: number } | null | undefined) => (v && typeof v === 'object' ? v.id : v)

/** Event staff edit any event; a contributor only their own drafts. */
export function canEditEvent(user: U, ev: { status: 'draft' | 'published'; createdBy?: number | { id: number } | null }): boolean {
  if (!user) return false
  if (hasRole(user, ...EVENT_STAFF)) return true
  return hasRole(user, 'contributor') && ev.status === 'draft' && String(ownerId(ev.createdBy)) === String(user.id)
}

/** A contributor who isn't also event staff. */
export const isContributorOnly = (user: { role?: string | null } | null | undefined) => hasRole(user, 'contributor') && !hasRole(user, ...EVENT_STAFF)

/** What a contributor may save: always a draft, never featured on Home. */
export function contributorEventData(data: Record<string, unknown>): Record<string, unknown> {
  const { featured: _f, featureUntil: _u, ...rest } = data
  return { ...rest, status: 'draft' }
}
