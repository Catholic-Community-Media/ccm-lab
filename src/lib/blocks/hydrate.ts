import type { StaffSection } from '@/lib/staff/directory'
import type { SideNav } from '@/lib/site/sideNav'
import { mapBlocks, type PageLayout } from './layout'

/** Fills server-side data into modules that need it before rendering (pure: callers fetch the data). */
export function hydrateLayout(layout: PageLayout, ctx: { pageKey?: string; staff: StaffSection[]; sideNav: SideNav | null }): PageLayout {
  return mapBlocks(layout, (b) => {
    if (b.type === 'People') {
      const pick = b.props.section as { id?: number | string } | null | undefined
      const sections = pick?.id != null ? ctx.staff.filter((s) => String(s.id) === String(pick.id)) : ctx.staff
      return { ...b, props: { ...b.props, sections } }
    }
    if (b.type === 'SideNav') return { ...b, props: { ...b.props, nav: ctx.sideNav } }
    return b
  })
}
