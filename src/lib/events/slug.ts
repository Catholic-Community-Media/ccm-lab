import { slugifyUrl } from '@/lib/site/paths'
import { RESERVED_SLUGS } from './types'

/** `/events/<slug>`: from the title, never `submit`/`print`, numbered when taken. Kept when the title changes (the hook only calls this when the slug is empty). */
export function uniqueSlug(title: string, taken: (s: string) => boolean): string {
  const base = slugifyUrl(title).slice(0, 80).replace(/-+$/, '') || 'event'
  const bad = (s: string) => RESERVED_SLUGS.has(s) || taken(s)
  if (!bad(base)) return base
  for (let n = 2; ; n++) if (!bad(`${base}-${n}`)) return `${base}-${n}`
}
