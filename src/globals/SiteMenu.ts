import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { emptyTree, validateMenuTree } from '@/lib/site/menuTree'

export const SiteMenu: GlobalConfig = {
  slug: 'siteMenu',
  label: 'Site menu',
  admin: { hidden: true },
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [
    {
      name: 'tree', type: 'json', defaultValue: emptyTree,
      validate: (v: unknown) => {
        if (v == null) return true
        const r = validateMenuTree(v)
        return r.ok ? true : r.error
      },
    },
  ],
  hooks: { afterChange: [() => safeRevalidateTag('site-menu')] },
}
