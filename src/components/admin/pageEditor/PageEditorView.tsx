import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { emptyLayout, validateLayout } from '@/lib/blocks/layout'
import { backLink, editorHint, editorTitle, parseFrom, type BackLink } from '@/lib/staff/editorNav'
import type { EditorTarget } from './editorApi'
import { PageEditor } from './PageEditor'
import { PREVIEW_CSS } from './previewCss.generated'

function LoadError({ message, back }: { message: string; back: BackLink }) {
  return (
    <div role="alert" style={{ padding: 32, maxWidth: 640, margin: '0 auto', background: '#fff', color: '#0b1220', minHeight: '100vh' }}>
      <p>This content couldn’t be loaded: {message}. Nothing was changed.</p>
      {/* A full page load on purpose (out of the full-screen editor view). */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href={back.href} style={{ color: '#1f2f66', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{back.label}</a>
    </div>
  )
}

/** Full-screen module editor: /admin/page-editor?page=<id>, ?show=<show id> or ?zone=footer-top, plus &from=<where Back goes>. */
export async function PageEditorView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const role = hasRole(req.user as never, 'admin') ? 'admin' : 'editor'
  const sp = (searchParams ?? {}) as Record<string, string | undefined>
  const from = parseFrom(sp.from)
  // The preview iframe gets the public site's CSS as text, so it never leaks into the admin chrome.
  const previewCss = PREVIEW_CSS
  const header = (target: EditorTarget, name: string, viewHref: string | null) => ({ title: editorTitle(target, name), hint: editorHint(target), back: backLink(from, target, viewHref) })

  if (sp.zone === 'footer-top') {
    const target = { kind: 'footerTop' } as const
    const g = (await req.payload.findGlobal({ slug: 'footerTop', depth: 0, req }).catch(() => null)) as { layout?: unknown; updatedAt?: string } | null
    const gv = g?.layout ? validateLayout(g.layout) : null
    const h = header(target, '', '/')
    if (gv && !gv.ok) return <LoadError message={gv.error} back={h.back} />
    return <PageEditor target={target} {...h} viewHref="/" status="published" role={role} initial={gv?.ok ? gv.layout : emptyLayout()} previewCss={previewCss} version={g?.updatedAt ?? 'new'} />
  }
  if (sp.show !== undefined) {
    const showId = Number(sp.show)
    if (!Number.isInteger(showId) || showId <= 0) redirect('/admin/show-pages')
    const show = (await req.payload.findByID({ collection: 'shows', id: showId, depth: 0, req }).catch(() => null)) as { name: string; slug: string } | null
    if (!show) redirect('/admin/show-pages')
    const target = { kind: 'show', id: showId } as const
    const viewHref = `/shows/${show.slug}`
    const found = await req.payload.find({ collection: 'showExtras', where: { show: { equals: showId } }, limit: 1, depth: 0, pagination: false, req }).catch(() => null)
    const ex = found?.docs[0] as { layout?: unknown; updatedAt?: string } | undefined
    const ev = ex?.layout ? validateLayout(ex.layout) : null
    const h = header(target, show.name, viewHref)
    if (ev && !ev.ok) return <LoadError message={ev.error} back={h.back} />
    return <PageEditor target={target} {...h} viewHref={viewHref} status="published" role={role} initial={ev?.ok ? ev.layout : emptyLayout()} previewCss={previewCss} version={ex?.updatedAt ?? 'new'} />
  }
  const id = Number(sp.page)
  if (!Number.isInteger(id) || id <= 0) redirect('/admin/pages-picker')
  const page = await req.payload.findByID({ collection: 'pages', id, draft: true, depth: 0, req }).catch(() => null)
  if (!page) redirect('/admin/pages-picker')
  const target = { kind: 'page', id } as const
  const viewHref = page.url ? `/${page.kind === 'secure' ? `secure/${page.url}` : page.url}` : null
  const v = page.layout ? validateLayout(page.layout) : null
  const h = header(target, page.name, viewHref)
  if (v && !v.ok) return <LoadError message={v.error} back={h.back} />
  return (
    <PageEditor target={target} {...h} viewHref={viewHref} status={page._status === 'published' ? 'published' : 'draft'} state={page.state} role={role}
      initial={v?.ok ? v.layout : emptyLayout()} previewCss={previewCss} version={page.updatedAt} />
  )
}
