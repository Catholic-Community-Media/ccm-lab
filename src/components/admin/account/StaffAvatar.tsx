import type { ServerProps } from 'payload'
import './avatar.css'

type Photo = { url?: string | null; sizes?: Record<string, { url?: string | null } | undefined> } | number | null | undefined

/** First letters of the name (or the email before @): "Mary Jones" → "MJ". */
export function initialsOf(u: { name?: string | null; email?: string | null } | null | undefined): string {
  const name = u?.name?.trim() || u?.email?.split('@')[0]?.replace(/[._-]+/g, ' ') || ''
  const parts = name.split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

/** admin.avatar: the signed-in person's photo (Account → Photo), else their initials. Payload links it to the Account page. */
export async function StaffAvatar({ user, payload }: ServerProps) {
  const u = user as { id?: number | string; name?: string | null; email?: string | null; photo?: Photo } | null | undefined
  let photo = u?.photo
  if (typeof photo === 'number' && payload) {
    try { photo = (await payload.findByID({ collection: 'media', id: photo, depth: 0, overrideAccess: true })) as Photo } catch { photo = null }
  }
  const url = photo && typeof photo === 'object' ? photo.sizes?.thumb?.url || photo.url : null
  return (
    <span className="staff-avatar" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny avatar from our own media */}
      {url ? <img src={url} alt="" /> : <span className="staff-avatar__initials">{initialsOf(u)}</span>}
    </span>
  )
}
