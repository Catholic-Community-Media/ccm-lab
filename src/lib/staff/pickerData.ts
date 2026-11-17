import 'server-only'
import type { Payload } from 'payload'
import { getBoardData } from '@/lib/site/queries'
import { loadAnnouncementOn, loadEditLog, loadPageStatuses } from './getStaffHome'
import { buildPickerGroups, type PickerGroup } from './picker'
import { lastEditByTarget } from './recent'
import { loadVisibleShows } from './showPagesData'

export async function getPickerData(payload: Payload, userId: number | string, now = Date.now()): Promise<PickerGroup[]> {
  const [board, pages, shows, announcementOn, log] = await Promise.all([
    getBoardData(), loadPageStatuses(payload), loadVisibleShows(payload), loadAnnouncementOn(payload), loadEditLog(payload, 500),
  ])
  return buildPickerGroups({ tree: board.tree, pages, shows, announcementOn, edits: lastEditByTarget(log, userId), now })
}
