const e = encodeURIComponent
/** Fallback share links when the device has no share sheet (no third-party scripts). */
export const shareLinks = (url: string, title: string) => ({
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`,
  x: `https://x.com/intent/post?url=${e(url)}&text=${e(title)}`,
  email: `mailto:?subject=${e(title)}&body=${e(url)}`,
})
