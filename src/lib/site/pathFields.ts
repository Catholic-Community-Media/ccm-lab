import type { ArrayField } from 'payload'
import { isReserved, isValidAlias, normalizeAlias } from './paths'
import { loadPathRows, pathConflict, type PathRow } from './pathTaken'

/** Shared `aliases` array for pages and system pages. */
export function aliasesField(collection: PathRow['collection']): ArrayField {
  return {
    name: 'aliases',
    type: 'array',
    labels: { singular: 'Alias', plural: 'Aliases' },
    admin: { description: 'Extra addresses that open this page, e.g. an old link from the previous website (no leading slash).' },
    fields: [{ name: 'path', type: 'text', required: true }],
    hooks: {
      beforeValidate: [
        ({ value }) =>
          Array.isArray(value) ? value.map((v: any) => ({ ...v, path: typeof v?.path === 'string' ? normalizeAlias(v.path) : v?.path })) : value,
      ],
    },
    validate: async (value: unknown, { req, id, siblingData, data }: { req: any; id?: number | string; siblingData?: any; data?: any }) => {
      const paths = (Array.isArray(value) ? value : []).map((v: any) => String(v?.path ?? '')).filter(Boolean)
      const own = String((data ?? siblingData)?.url ?? '')
      const seen = new Set<string>()
      const rows = paths.length ? await loadPathRows(req.payload) : []
      for (const p of paths) {
        if (seen.has(p)) return `“/${p}” is listed twice`
        seen.add(p)
        if (!isValidAlias(p)) return `“${p}” is not a valid alias: use lowercase letters, numbers and hyphens, separated by “/”`
        if (isReserved(p)) return `“/${p}” belongs to a built-in page`
        if (collection === 'pages' && own && p === own) return "An alias can't be the page's own URL"
        const owner = pathConflict(p, rows, { collection, id })
        if (owner) return `“/${p}” is already used by another page`
      }
      return true
    },
  }
}
