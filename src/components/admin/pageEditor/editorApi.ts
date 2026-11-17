import type { PageLayout } from '@/lib/blocks/layout'

export type EditorTarget = { kind: 'page'; id: number } | { kind: 'footerTop' } | { kind: 'show'; id: number }
export class SaveError extends Error { constructor(message: string, readonly stale: boolean) { super(message) } }

export async function saveLayout(target: EditorTarget, layout: PageLayout, base: string, publish: boolean, autosave = false): Promise<string> {
  const res = await fetch('/api/page-editor/save', {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target, layout, base, publish, autosave }),
  })
  const body = (await res.json().catch(() => ({}))) as { version?: string; error?: string; stale?: boolean }
  if (!res.ok || !body.version) throw new SaveError(body.error ?? 'Couldn’t save', res.status === 409)
  return body.version
}
