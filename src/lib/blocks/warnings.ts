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

/** Cards: a card with a title and a link that is typed but unusable (an empty link just means the card isn't clickable). */
function badCardLink(items: unknown): string | null {
  return badLink((Array.isArray(items) ? (items as Props[]) : []).map((i) => ({ label: i?.title, href: i?.href })).filter((i) => str(i.href).trim()))
}

export const MIN_CARDS = 2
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
      return zeffyEmbed(str(props.formUrl)) ? null : 'Paste a Zeffy form’s link or its embed code (donation, ticketing or newsletter form).'
    case 'Columns':
      return visibleSlots('Columns', props).some((k) => Array.isArray(props[k]) && (props[k] as unknown[]).length > MAX_PER_COLUMN) ? COLUMN_FULL : null
    case 'Headline':
      if (!(props.image as { url?: string } | null | undefined)?.url) return 'Choose or upload an image.'
      if (!str(props.title).trim()) return 'Add a title.'
      return badLink([{ label: props.buttonLabel, href: props.buttonHref }])
    case 'Cards':
      if ((Array.isArray(props.items) ? props.items.length : 0) < MIN_CARDS) return 'Add at least two cards: a row holds two to four.'
      return badCardLink(props.items)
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
