import { creditText, tagOf, type GraphicsSettings } from '@/lib/photos/graphicsSettings'
import { normalizePhotoShapes } from '@/lib/photos/settings'
import type { TagColor } from '@/lib/photos/shapes'
import { imageVersion, newsImagePath } from '@/lib/photos/version'

export type StoryPhotoInfo = { wide: string; social: string; tag: { text: string; tone: TagColor } | null; credit: string | null }

/** Wide (clean) for the site, Social (or Wide) with graphics for link previews; tag + credit for the page to draw (Plan 16 §6). */
export function storyPhotoInfo(d: { id: number; updatedAt: string; image?: unknown; photoShapes?: unknown }, s: GraphicsSettings): StoryPhotoInfo {
  const img = d.image && typeof d.image === 'object' ? (d.image as { width?: number | null; height?: number | null; focalX?: number | null; focalY?: number | null; updatedAt?: string | null }) : null
  const ps = normalizePhotoShapes(d.photoShapes, img?.width && img.height ? { width: img.width, height: img.height, focalX: img.focalX, focalY: img.focalY } : null)
  const v = imageVersion(d.updatedAt, img?.updatedAt)
  const tag = tagOf(ps.wide.graphics.tag, s)
  return {
    wide: newsImagePath(d.id, 'wide', v),
    social: newsImagePath(d.id, ps.social.on ? 'social' : 'wide', v, { g: true }),
    tag: tag ? { text: tag.text, tone: s.tags.find((x) => x.id === ps.wide.graphics.tag.id)!.color } : null,
    credit: creditText(ps.wide.graphics.credit, s),
  }
}

/** A feed item's picture: its own, else its feed's fallback, else the site's Fallback photo (spec §7). */
export const wireImageOf = (item: string | null | undefined, feedFallback: string | null | undefined, siteFallback: string | null | undefined): string | null => item || feedFallback || siteFallback || null
