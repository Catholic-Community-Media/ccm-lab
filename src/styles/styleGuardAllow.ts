/** Justified exceptions to the style guard: `match` is a substring of the offending declaration. Give every entry a reason. */
export const ALLOW: readonly { file: string; match: string; reason: string }[] = []

/** Public CSS not yet moved onto tokens (Plan 14). Each sweep task removes its files; the list must end empty. */
export const PENDING: readonly string[] = [
  'src/app/(frontend)/chrome/chrome.css',
  'src/app/(frontend)/chrome/megamenu.css',
  'src/app/(frontend)/events/events.css',
  'src/app/(frontend)/listen/listen.css',
  'src/app/(frontend)/news/news.css',
  'src/app/(frontend)/pages/page.css',
  'src/app/(frontend)/schedule/guide.css',
  'src/app/(frontend)/shows/shows.css',
  'src/app/(frontend)/staff/staff.css',
  'src/app/(frontend)/watch/watch.css',
  'src/blocks/blocks.css',
  'src/blocks/form.css',
  'src/blocks/prayer.css',
  'src/components/events/upcoming.css',
  'src/components/liturgy/today.css',
  'src/components/news/news-card.css',
  'src/components/schedule/schedule.css',
  'src/player/player.css',
]
