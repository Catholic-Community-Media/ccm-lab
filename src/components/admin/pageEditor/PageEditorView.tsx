import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { emptyLayout, validateLayout } from '@/lib/blocks/layout'
import { PageEditor } from './PageEditor'

/** Full-screen module editor: /admin/page-editor?page=<id> (Task 8 adds ?zone=footer-top). No admin chrome. */
export async function PageEditorView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const role = hasRole(req.user as never, 'admin') ? 'admin' : 'editor'
  const id = Number((searchParams as Record<string, string | undefined>)?.page)
  if (!Number.isInteger(id) || id <= 0) redirect('/admin/site')
  const page = await req.payload.findByID({ collection: 'pages', id, draft: true, depth: 0, req }).catch(() => null)
  if (!page) redirect('/admin/site')
  const v = page.layout ? validateLayout(page.layout) : null
  return (
    <PageEditor
      target={{ kind: 'page', id }}
      title={page.name}
      viewHref={page.url ? `/${page.kind === 'secure' ? `secure/${page.url}` : page.url}` : null}
      status={page._status === 'published' ? 'published' : 'draft'}
      state={page.state}
      role={role}
      initial={v?.ok ? v.layout : emptyLayout()}
      version={page.updatedAt}
    />
  )
}
