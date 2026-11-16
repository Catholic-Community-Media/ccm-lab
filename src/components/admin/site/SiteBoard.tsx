import type { AdminViewServerProps } from 'payload'
import { fontVariables } from '@/styles/fonts'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { getBoardData } from '@/lib/site/queries'
import { Board } from './Board'

export async function SiteBoard({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const data = await getBoardData()
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user} visibleEntities={visibleEntities}>
      <Gutter>
        <div className={`sbx ${fontVariables}`}>
          <h1 className="sb__title">Menu &amp; pages</h1>
          <p className="sb__intro">Decide which pages exist and where they appear in the menu. To change what’s <em>on</em> a page, use <strong>Edit page</strong>. Changes here save automatically and go live right away.</p>
        </div>
        <Board data={data} />
      </Gutter>
    </DefaultTemplate>
  )
}
