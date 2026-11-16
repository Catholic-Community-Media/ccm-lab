import type { AdminViewServerProps } from 'payload'
import { Gutter } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import { getStaffHome, type StaffUser } from '@/lib/staff/getStaffHome'
import { Home } from './Home'

/** admin.components.views.dashboard: the staff Home at /admin, inside Payload's sidebar template. Server-rendered. */
export async function HomeView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  const home = await getStaffHome(req.payload, req.user as unknown as StaffUser)
  return (
    <Gutter>
      <Home home={home} />
    </Gutter>
  )
}
