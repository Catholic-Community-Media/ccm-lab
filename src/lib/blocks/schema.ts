// Block names shared by the editor config, the public renderer and server hooks (no React here).
export const BLOCK_TYPES = ['Text', 'TextImage', 'Columns', 'Image', 'Buttons', 'Links', 'Documents', 'YouTube', 'Vimeo', 'LatestVideos', 'GoogleMap', 'Embed', 'People', 'SideNav', 'Donate'] as const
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
}
/** Plain-text props rendered as React children: anything but a string (or absent) would crash the page. */
export const STRING_PROPS: Record<string, string[]> = { Image: ['caption'], TextImage: ['caption'] }
/** The slots of a block that show: Columns shows col3 only in the "three" layout (hidden content is kept and still checked). */
export function visibleSlots(type: string, props: Record<string, unknown>): readonly string[] {
  const slots = SLOT_FIELDS[type] ?? []
  return type === 'Columns' && props.layout !== 'three' ? slots.filter((s) => s !== 'col3') : slots
}
