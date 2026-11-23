import type { PhotoCredit, PhotoTag } from '@/lib/news/photoInfo'

/** A story's tag and credit drawn over its clean photo, each in the spot chosen for it (Plan 16). The parent is position: relative. */
export function PhotoOverlay({ tag, credit }: { tag: PhotoTag | null; credit: PhotoCredit | null }) {
  return (
    <>
      {tag ? <span className={`news-photo-tag news-photo-tag--${tag.tone} news-photo-at--${tag.spot}`}>{tag.text}</span> : null}
      {credit ? <span className={`news-photo-credit news-photo-at--${credit.spot}`}>{credit.text}</span> : null}
    </>
  )
}
