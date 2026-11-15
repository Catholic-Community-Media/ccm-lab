import { allBlocks, type PageLayout } from './layout'
import { ADMIN_ONLY_BLOCKS } from './schema'

const adminBlocks = (l: PageLayout | null) => {
  // allBlocks walks into Columns slots: an Embed inside a column is guarded like any other.
  const all = l ? allBlocks(l) : []
  return new Map(all.filter((b) => ADMIN_ONLY_BLOCKS.includes(b.type)).map((b) => [b.props.id, JSON.stringify(b.props)]))
}

/** True when a save adds, edits or removes an admin-only block (non-admins may only move other blocks around it). */
export function adminBlocksChanged(next: PageLayout | null, prev: PageLayout | null): boolean {
  const a = adminBlocks(next)
  const b = adminBlocks(prev)
  if (a.size !== b.size) return true
  for (const [id, json] of a) if (b.get(id) !== json) return true
  return false
}
