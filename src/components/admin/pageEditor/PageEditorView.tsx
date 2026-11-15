import type { AdminViewServerProps } from 'payload'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { emptyLayout, validateLayout } from '@/lib/blocks/layout'
import { PageEditor } from './PageEditor'

function LoadError({ message }: { message: string }) {
  return (
    <div role="alert" style={{ padding: 32, maxWidth: 640, margin: '0 auto', background: '#fff', color: '#0b1220', minHeight: '100vh' }}>
      <p>This content couldn’t be loaded: {message}. Nothing was changed.</p>
      {/* A full page load on purpose (out of the full-screen editor view). */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/admin/site" style={{ color: '#1f2f66', fontWeight: 600 }}>Back to Site</a>
    </div>
  )
}

/** Full-screen module editor: /admin/page-editor?page=<id>, ?show=<show id> or ?zone=footer-top. No admin chrome. */
export async function PageEditorView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const role = hasRole(req.user as never, 'admin') ? 'admin' : 'editor'
  const sp = (searchParams ?? {}) as Record<string, string | undefined>
  // The preview iframe gets the public site's CSS as text, so it never leaks into the admin chrome.
  const previewCss = (await Promise.all(['src/styles/tokens.css', 'src/styles/base.css', 'src/blocks/blocks.css'].map((f) => readFile(path.join(process.cwd(), f), 'utf8').catch(() => '')))).join('\n')
  if (sp.zone === 'footer-top') {
    const g = (await req.payload.findGlobal({ slug: 'footerTop', depth: 0, req }).catch(() => null)) as { layout?: unknown; updatedAt?: string } | null
    const gv = g?.layout ? validateLayout(g.layout) : null
    if (gv && !gv.ok) return <LoadError message={gv.error} />
    return (
      <PageEditor
        target={{ kind: 'footerTop' }} title="Footer top" viewHref="/" status="published" role={role}
        initial={gv?.ok ? gv.layout : emptyLayout()} previewCss={previewCss} version={g?.updatedAt ?? 'new'}
      />
    )
  }
  if (sp.show !== undefined) {
    const showId = Number(sp.show)
    if (!Number.isInteger(showId) || showId <= 0) redirect('/admin/site')
    const show = (await req.payload.findByID({ collection: 'shows', id: showId, depth: 0, req }).catch(() => null)) as { name: string; slug: string } | null
    if (!show) redirect('/admin/site')
    const found = await req.payload.find({ collection: 'showExtras', where: { show: { equals: showId } }, limit: 1, depth: 0, pagination: false, req }).catch(() => null)
    const ex = found?.docs[0] as { layout?: unknown; updatedAt?: string } | undefined
    const ev = ex?.layout ? validateLayout(ex.layout) : null
    if (ev && !ev.ok) return <LoadError message={ev.error} />
    return (
      <PageEditor
        target={{ kind: 'show', id: showId }} title={`${show.name} — page extras`} viewHref={`/shows/${show.slug}`} status="published" role={role}
        initial={ev?.ok ? ev.layout : emptyLayout()} previewCss={previewCss} version={ex?.updatedAt ?? 'new'}
      />
    )
  }
  const id = Number(sp.page)
  if (!Number.isInteger(id) || id <= 0) redirect('/admin/site')
  const page = await req.payload.findByID({ collection: 'pages', id, draft: true, depth: 0, req }).catch(() => null)
  if (!page) redirect('/admin/site')
  const v = page.layout ? validateLayout(page.layout) : null
  if (v && !v.ok) return <LoadError message={v.error} />
  return (
    <PageEditor
      target={{ kind: 'page', id }}
      title={page.name}
      viewHref={page.url ? `/${page.kind === 'secure' ? `secure/${page.url}` : page.url}` : null}
      status={page._status === 'published' ? 'published' : 'draft'}
      state={page.state}
      role={role}
      initial={v?.ok ? v.layout : emptyLayout()}
      previewCss={previewCss}
      version={page.updatedAt}
    />
  )
}
