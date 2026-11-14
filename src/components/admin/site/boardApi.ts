import type { RefKind } from '@/lib/site/menuTree'

export const COLLECTION: Record<RefKind, 'pages' | 'menuLinks' | 'systemPages'> = { page: 'pages', link: 'menuLinks', system: 'systemPages' }

type ErrBody = { error?: string; errors?: { message?: string; data?: { errors?: { message?: string }[] } }[] }

function message(body: ErrBody, fallback: string): string {
  if (body.error) return body.error
  const nested = body.errors?.flatMap((e) => e.data?.errors?.map((x) => x.message) ?? [e.message]).filter(Boolean)
  return nested?.length ? nested.join('; ') : fallback
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  const body = (await res.json().catch(() => ({}))) as T & ErrBody
  if (!res.ok) throw new ApiError(message(body, res.statusText || 'Something went wrong'), res.status)
  return body
}

export const putTree = (tree: unknown, base: string, keepalive = false) =>
  call<{ ok: true; version: string }>('/api/site-menu/tree', { method: 'PUT', body: JSON.stringify({ tree, base }), keepalive })

export type CreatedCard = { ok: true; ref: { kind: RefKind; id: number | string }; info: { label: string; href: string; state: 'inMenu' | 'hidden' | 'off' } }
export const createCard = (body: Record<string, unknown>) => call<CreatedCard>('/api/site-menu/create-card', { method: 'POST', body: JSON.stringify(body) })

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Doc = Record<string, any>
export const loadDoc = (kind: RefKind, id: number | string) => call<Doc>(`/api/${COLLECTION[kind]}/${id}?depth=0&draft=true`)
/** True when the page has been published (the live document's status; drafts never change it). */
export const pageIsPublished = async (id: number | string) => (await call<Doc>(`/api/pages/${id}?depth=0&draft=false`))._status === 'published'

/** Saves settings. Pages keep their published/draft status: published pages are re-published, drafts stay drafts. */
export function patchDoc(kind: RefKind, id: number | string, data: Doc, status?: string) {
  const isPage = kind === 'page'
  const publish = isPage && status === 'published'
  const qs = isPage ? `?depth=0&draft=${publish ? 'false' : 'true'}` : '?depth=0'
  return call<{ doc: Doc }>(`/api/${COLLECTION[kind]}/${id}${qs}`, {
    method: 'PATCH',
    body: JSON.stringify(isPage ? { ...data, _status: publish ? 'published' : 'draft' } : data),
  })
}

export const deleteDoc = (kind: RefKind, id: number | string) => call<unknown>(`/api/${COLLECTION[kind]}/${id}`, { method: 'DELETE' })
