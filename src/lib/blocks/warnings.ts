import { mapsEmbed, vimeoEmbed, youtubeEmbed, youtubePlaylistId, zeffyEmbed } from './embeds'
import { safeHref } from './links'
import { MAX_COLUMNS_MODULES, MAX_PER_COLUMN, SLOT_FIELDS, visibleSlots } from './schema'

type Props = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' ? v : '')

function badLink(items: unknown): string | null {
  for (const i of Array.isArray(items) ? (items as Props[]) : []) {
    const label = str(i?.label).trim()
    if (label && !safeHref(str(i?.href).trim())) return `“${label}” needs a link: a page like /about, or a full https:// address.`
  }
  return null
}

export const COLUMN_FULL = `A column can hold at most ${MAX_PER_COLUMN} modules — remove one to save.`
export const TOO_MANY_COLUMNS = `A page can hold at most ${MAX_COLUMNS_MODULES} Columns modules — remove one to save.`
export const COLUMN3_HIDDEN = 'Column 3 is hidden in this layout. Its modules are kept, but they won’t show.'

/** Editor notes for a Columns block: a shown column over the cap, too many Columns on the page, modules kept in a hidden column 3. */
export function columnsNotes(props: Props, columnsOnPage: number): string[] {
  const notes: string[] = []
  const w = blockWarning('Columns', props)
  if (w) notes.push(w)
  if (columnsOnPage > MAX_COLUMNS_MODULES) notes.push(TOO_MANY_COLUMNS)
  const shown = visibleSlots('Columns', props)
  if (SLOT_FIELDS.Columns.some((k) => !shown.includes(k) && Array.isArray(props[k]) && (props[k] as unknown[]).length > 0)) notes.push(COLUMN3_HIDDEN)
  return notes
}

/** A plain-language reason a module shows nothing (or less than expected) on the page; null when it is fine. Shown only in the editor. */
export function blockWarning(type: string, props: Props): string | null {
  switch (type) {
    case 'Image':
    case 'TextImage':
      return (props.image as { url?: string } | null | undefined)?.url ? null : 'Choose or upload an image.'
    case 'YouTube':
      return youtubeEmbed(str(props.url)) ? null : 'That isn’t a YouTube video or playlist link. Copy the address from YouTube’s Share button.'
    case 'Vimeo':
      return vimeoEmbed(str(props.url)) ? null : 'That isn’t a Vimeo video link.'
    case 'LatestVideos':
      return youtubePlaylistId(str(props.url)) ? null : 'Paste a YouTube playlist link (it contains “list=”).'
    case 'GoogleMap':
      return mapsEmbed(str(props.place)) ? null : 'Type an address, e.g. 11924 Sunray Ave, Baton Rouge, LA.'
    case 'Donate':
      return zeffyEmbed(str(props.formUrl)) ? null : 'Paste the link to a Zeffy donation form (it contains “donation-form”).'
    case 'Columns':
      return visibleSlots('Columns', props).some((k) => Array.isArray(props[k]) && (props[k] as unknown[]).length > MAX_PER_COLUMN) ? COLUMN_FULL : null
    case 'Buttons':
    case 'Links':
      return badLink(props.items)
    case 'Documents': {
      const items = Array.isArray(props.items) ? (props.items as { file?: { url?: string } | null }[]) : []
      return items.some((i) => i?.file?.url) ? null : 'Choose or upload a PDF.'
    }
    default:
      return null
  }
}
