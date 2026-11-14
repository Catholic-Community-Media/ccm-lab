import type { GlobalConfig } from 'payload'
import { ValidationError } from 'payload'
import { hasRole, isEditorOrAdmin } from '@/access/roles'
import { adminBlocksChanged } from '@/lib/blocks/adminGuard'
import { sanitizeLayout } from '@/lib/blocks/sanitize'
import { validateLayout } from '@/lib/blocks/layout'
import { safeRevalidateTag } from '@/lib/revalidate'

export const FOOTER_TOP_TAG = 'footer-top'

const notAdmin = (u: unknown) => !!u && !hasRole(u as { role?: string } | null, 'admin')

export const FooterTop: GlobalConfig = {
  slug: 'footerTop',
  label: 'Footer top',
  admin: { hidden: true },
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [{ name: 'layout', type: 'json' }],
  hooks: {
    beforeChange: [({ data, originalDoc, req }) => {
      if (!data || data.layout === undefined) return data
      const prev = originalDoc?.layout ? validateLayout(originalDoc.layout) : null
      const prevLayout = prev?.ok ? prev.layout : null
      if (data.layout === null) {
        // An editor can't clear an Embed an admin added by nulling the layout.
        if (notAdmin(req.user) && adminBlocksChanged(null, prevLayout)) {
          throw new ValidationError({ errors: [{ path: 'layout', message: 'Only admins can add or change Embed modules' }] })
        }
        return data
      }
      const r = validateLayout(data.layout)
      if (!r.ok) throw new ValidationError({ errors: [{ path: 'layout', message: r.error }] })
      // Seeds and scripts run without req.user and are trusted.
      if (notAdmin(req.user) && adminBlocksChanged(r.layout, prevLayout)) {
        throw new ValidationError({ errors: [{ path: 'layout', message: 'Only admins can add or change Embed modules' }] })
      }
      data.layout = sanitizeLayout(r.layout)
      return data
    }],
    afterChange: [() => { safeRevalidateTag(FOOTER_TOP_TAG) }],
  },
}
