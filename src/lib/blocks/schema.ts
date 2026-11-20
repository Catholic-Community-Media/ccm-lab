// Block names shared by the editor config, the public renderer and server hooks (no React here).
export const BLOCK_TYPES = ['Text', 'TextImage', 'Columns', 'Image', 'Buttons', 'Links', 'Documents', 'YouTube', 'Vimeo', 'LatestVideos', 'GoogleMap', 'Embed', 'People', 'SideNav', 'Donate', 'Headline', 'Cards', 'Form', 'PrayerIntentions', 'UpcomingEvents', 'LatestNews', 'TodayInTheChurch'] as const
export type BlockType = (typeof BLOCK_TYPES)[number]
export const ADMIN_ONLY_BLOCKS: readonly string[] = ['Embed']
/** Props holding Puck rich text (HTML), sanitized on every save. */
export const RICH_FIELDS: Record<string, string[]> = { Text: ['text'], TextImage: ['text'] }
export const WIDTHS = ['normal', 'wide', 'full'] as const
export type Width = (typeof WIDTHS)[number]

/** Props holding Puck slots (arrays of nested blocks). Only Columns has them, and every tree walk follows exactly these. */
export const SLOT_FIELDS: Record<string, readonly string[]> = { Columns: ['col1', 'col2', 'col3'] }
/** The only modules a column may hold (simple content; no Columns, People, Side menu, Latest videos, Map or Embed). */
export const COLUMN_BLOCKS: readonly string[] = ['Text', 'TextImage', 'Image', 'Buttons', 'Links', 'Documents', 'YouTube', 'Vimeo', 'Donate']
export const COLUMN_LAYOUTS = ['equal', 'wide-left', 'wide-right', 'three'] as const
export type ColumnLayout = (typeof COLUMN_LAYOUTS)[number]
export const MAX_PER_COLUMN = 3
export const MAX_COLUMNS_MODULES = 3
/** Props limited to a fixed set of values (checked by validateLayout when present). `width` is checked on every module. */
export const ENUM_PROPS: Record<string, Record<string, readonly unknown[]>> = {
  Columns: { layout: COLUMN_LAYOUTS },
  TextImage: { side: ['left', 'right'], imageSize: ['small', 'medium'] },
  Headline: { height: ['short', 'tall'], align: ['left', 'center'] },
  Cards: { style: ['images', 'text'] },
  LatestVideos: { count: [3, 4, 6] },
  UpcomingEvents: { kind: ['all', 'ccm', 'community'] },
}
/** Plain-text props rendered as React children (or attributes): anything but a string (or absent) would crash the page. Rich text and Embed html are checked separately. */
export const STRING_PROPS: Record<string, string[]> = {
  Image: ['caption'], TextImage: ['caption'],
  Links: ['title'], Documents: ['title'], People: ['title'], LatestVideos: ['title', 'url'],
  Donate: ['label', 'formUrl'], YouTube: ['url', 'title'], Vimeo: ['url', 'title'], GoogleMap: ['place', 'title'], Embed: ['url', 'title'],
  Headline: ['title', 'subtitle', 'buttonLabel', 'buttonHref'], Form: ['heading'], PrayerIntentions: ['heading'], UpcomingEvents: ['title'], LatestNews: ['title', 'sections'], TodayInTheChurch: ['heading'],
}
/** Number props with the min/max of their editor field (Puck's number input never stores a value outside them). */
export const NUMBER_PROPS: Record<string, Record<string, readonly [number, number]>> = {
  Donate: { height: [500, 1600] }, GoogleMap: { height: [200, 800] }, Embed: { height: [100, 2000] }, UpcomingEvents: { count: [1, 12] }, LatestNews: { count: [1, 12] },
}
/** Props holding a picked media item (or null): its url / alt / filename must be strings, width / height numbers. */
export const MEDIA_PROPS: Record<string, string[]> = { Image: ['image'], TextImage: ['image'], Headline: ['image'] }
/** Props holding a picked record (or null): `{ id: number, title: string }`. */
export const PICK_PROPS: Record<string, string[]> = { Form: ['form'] }
export type ItemSpec = { max?: number; strings: string[]; media?: string[]; enums?: Record<string, readonly unknown[]> }
/** Array props (the items of Buttons, Links, Documents, Cards): an array of objects whose plain-text fields are strings. */
export const ITEM_PROPS: Record<string, Record<string, ItemSpec>> = {
  Buttons: { items: { max: 4, strings: ['label', 'href'], enums: { style: ['primary', 'secondary'] } } },
  Links: { items: { strings: ['label', 'href', 'description'] } },
  Documents: { items: { strings: ['label'], media: ['file'] } },
  Cards: { items: { max: 4, strings: ['title', 'text', 'href', 'linkLabel'], media: ['image'] } },
}
/** The slots of a block that show: Columns shows col3 only in the "three" layout (hidden content is kept and still checked). */
export function visibleSlots(type: string, props: Record<string, unknown>): readonly string[] {
  const slots = SLOT_FIELDS[type] ?? []
  return type === 'Columns' && props.layout !== 'three' ? slots.filter((s) => s !== 'col3') : slots
}
