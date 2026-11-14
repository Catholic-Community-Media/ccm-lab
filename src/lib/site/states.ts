export type PageState = 'inMenu' | 'hidden' | 'off'
export type LinkState = 'inMenu' | 'hidden'
export const PAGE_STATES: { label: string; value: PageState }[] = [
  { label: 'In menu', value: 'inMenu' }, { label: 'Hidden (link only)', value: 'hidden' }, { label: 'Off', value: 'off' },
]
export const LINK_STATES = PAGE_STATES.filter((s) => s.value !== 'off') as { label: string; value: LinkState }[]
export const isPublic = (s: PageState) => s === 'inMenu' || s === 'hidden'
export const showsInMenu = (s: PageState | LinkState) => s === 'inMenu'
