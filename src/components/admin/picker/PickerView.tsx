import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { getPickerData } from '@/lib/staff/pickerData'
import { ScreenFrame } from '../screens/ScreenFrame'
import { PickerList } from './PickerList'

/** /admin/pages-picker: find any page, show page or the announcement bar and open it in the page editor. */
export async function PickerView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const groups = await getPickerData(req.payload, req.user.id)
  return (
    <ScreenFrame title="Change a page" hint="Pick the page you want to change. To add pages or change the menu, use Menu & pages.">
      <PickerList groups={groups} />
    </ScreenFrame>
  )
}
