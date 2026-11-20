/** Justified exceptions to the style guard: `match` is a substring of the offending declaration. Give every entry a reason. */
export const ALLOW: readonly { file: string; match: string; reason: string }[] = [
  { file: 'src/components/news/news-card.css', match: 'font-size: 0.8em', reason: 'reflection tile scales with its own box (em), on cards and story pages alike' },
  { file: 'src/components/news/news-card.css', match: 'font-size: 0.85em', reason: 'reflection tile scales with its own box (em)' },
  { file: 'src/components/liturgy/today.css', match: 'font-size: 0', reason: 'phone calendar: reflection tag shrinks to a dot (text hidden, label kept)' },
]

/** Public CSS not yet moved onto tokens (Plan 14). Each sweep task removes its files; the list must end empty. */
export const PENDING: readonly string[] = [
  'src/app/(frontend)/events/events.css',
  'src/app/(frontend)/pages/page.css',
  'src/app/(frontend)/schedule/guide.css',
  'src/blocks/blocks.css',
  'src/blocks/form.css',
  'src/blocks/prayer.css',
  'src/components/events/upcoming.css',
  'src/components/schedule/schedule.css',
]
