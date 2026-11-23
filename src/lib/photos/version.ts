const ms = (v: string | null | undefined) => { const n = v ? Date.parse(v) : NaN; return Number.isFinite(n) ? n : 0 }
/** Changes whenever the story or its photo is saved, so cached images can live for a week. */
export const imageVersion = (storyUpdatedAt: string | null | undefined, photoUpdatedAt: string | null | undefined) => `${ms(storyUpdatedAt)}-${ms(photoUpdatedAt)}`
export function newsImagePath(storyId: number, shape: string, v: string, o: { g?: boolean; download?: boolean } = {}): string {
  return `/api/news-image/${storyId}/${shape}?v=${v}${o.g ? '&g=1' : ''}${o.download ? '&download=1' : ''}`
}
