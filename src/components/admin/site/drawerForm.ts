import type { RefKind } from '@/lib/site/menuTree'
import type { Doc } from './boardApi'

export type Form = {
  menuLabel: string; name: string; url: string; label: string; href: string; route: string
  state: string; searchDescription: string; tabTitle: string; aliases: string[]; newTab: boolean
  secureMode: string; secureRoles: string[]; password: string
}

export function docToForm(doc: Doc): Form {
  return {
    menuLabel: doc.menuLabel ?? '', name: doc.name ?? '', url: doc.url ?? '', label: doc.label ?? '', href: doc.href ?? '', route: doc.route ?? '',
    state: doc.state ?? 'off', searchDescription: doc.searchDescription ?? '', tabTitle: doc.tabTitle ?? '',
    aliases: (doc.aliases ?? []).map((a: { path?: string }) => a.path ?? ''), newTab: doc.newTab !== false,
    secureMode: doc.secure?.mode ?? 'staff', secureRoles: doc.secure?.roles ?? ['admin', 'editor'], password: '',
  }
}

export function formToPatch(kind: RefKind, f: Form, secure: boolean): Doc {
  const aliases = f.aliases.map((p) => p.trim()).filter(Boolean).map((path) => ({ path }))
  if (kind === 'link') return { label: f.label, href: f.href, state: f.state, newTab: f.newTab }
  if (kind === 'system') return { menuLabel: f.menuLabel, state: f.state, searchDescription: f.searchDescription, tabTitle: f.tabTitle, aliases }
  const patch: Doc = { menuLabel: f.menuLabel, name: f.name, url: f.url, state: f.state, searchDescription: f.searchDescription, tabTitle: f.tabTitle, aliases }
  if (secure) {
    patch.secure = { mode: f.secureMode, ...(f.secureMode === 'password' ? {} : { roles: f.secureRoles }), ...(f.password ? { password: f.password } : {}) }
  }
  return patch
}
