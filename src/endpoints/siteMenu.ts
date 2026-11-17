import type { Endpoint, PayloadRequest } from 'payload'
import { hasRole } from '@/access/roles'
import { validateMenuTree } from '@/lib/site/menuTree'
import { isStale, STALE_MESSAGE } from '@/lib/site/staleSave'
import { slugifyUrl } from '@/lib/site/paths'
import { linkInfo, pageInfo } from '@/lib/site/refInfo'

function guard(req: PayloadRequest): Response | null {
  if (!req.user) return Response.json({ error: 'Sign in required' }, { status: 401 })
  if (!hasRole(req.user as { role?: string | null }, 'admin', 'editor')) return Response.json({ error: 'Not allowed' }, { status: 403 })
  return null
}

async function body(req: PayloadRequest): Promise<Record<string, unknown> | null> {
  try {
    const b = await (req as unknown as { json: () => Promise<unknown> }).json()
    return b && typeof b === 'object' ? (b as Record<string, unknown>) : null
  } catch {
    return null
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

function errorMessage(err: unknown): string {
  const e = err as { message?: string; data?: { errors?: { message?: string }[] } }
  const msgs = e?.data?.errors?.map((x) => x.message).filter(Boolean)
  return msgs?.length ? msgs.join('; ') : (e?.message ?? 'Something went wrong')
}

export const siteMenuTreeEndpoint: Endpoint = {
  path: '/site-menu/tree',
  method: 'put',
  handler: async (req) => {
    const denied = guard(req)
    if (denied) return denied
    const b = await body(req)
    const r = validateMenuTree(b?.tree)
    if (!r.ok) return Response.json({ error: r.error }, { status: 400 })
    const current = await req.payload.findGlobal({ slug: 'siteMenu', overrideAccess: true, depth: 0 })
    if (isStale(b?.base, current?.updatedAt)) {
      return Response.json({ error: STALE_MESSAGE, stale: true }, { status: 409 })
    }
    const saved = await req.payload.updateGlobal({ slug: 'siteMenu', data: { tree: r.tree }, overrideAccess: true })
    return Response.json({ ok: true, version: saved.updatedAt })
  },
}

export const siteMenuCreateCardEndpoint: Endpoint = {
  path: '/site-menu/create-card',
  method: 'post',
  handler: async (req) => {
    const denied = guard(req)
    if (denied) return denied
    const b = await body(req)
    if (!b) return Response.json({ error: 'Invalid request' }, { status: 400 })
    const kind = b.kind
    try {
      if (kind === 'page' || kind === 'secure') {
        const name = str(b.name)
        if (!name) return Response.json({ error: 'Give the page a name' }, { status: 400 })
        const url = str(b.url) || slugifyUrl(name)
        const doc = await req.payload.create({
          collection: 'pages',
          overrideAccess: true,
          draft: false,
          data: {
            kind, name, menuLabel: name, url, state: 'off', _status: 'published',
            ...(kind === 'secure' ? { secure: { mode: 'staff' } } : {}),
          } as never,
        })
        return Response.json({ ok: true, ref: { kind: 'page', id: doc.id }, info: pageInfo(doc) })
      }
      if (kind === 'link') {
        const label = str(b.label)
        const href = str(b.href)
        if (!label) return Response.json({ error: 'Give the link a label' }, { status: 400 })
        const doc = await req.payload.create({
          collection: 'menuLinks', overrideAccess: true,
          data: { label, href, state: 'inMenu', newTab: href.startsWith('http') },
        })
        return Response.json({ ok: true, ref: { kind: 'link', id: doc.id }, info: linkInfo(doc) })
      }
      return Response.json({ error: 'Unknown card kind' }, { status: 400 })
    } catch (err) {
      req.payload.logger.error({ err }, 'site-menu create-card failed')
      return Response.json({ error: errorMessage(err) }, { status: 400 })
    }
  },
}
