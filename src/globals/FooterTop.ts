import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { guardLayoutData } from '@/lib/blocks/pageLayoutHook'
import { safeRevalidateTag } from '@/lib/revalidate'

export const FOOTER_TOP_TAG = 'footer-top'

// Retired in Plan 18 (replaced by the Announcement global). Kept registered and hidden so its table needs no migration; nothing reads it.
export const FooterTop: GlobalConfig = {
  slug: 'footerTop',
  label: 'Announcement bar',
  admin: { hidden: true },
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [{ name: 'layout', type: 'json' }],
  hooks: {
    beforeChange: [({ data, originalDoc, req }) => guardLayoutData(data, originalDoc, req)],
    afterChange: [() => { safeRevalidateTag(FOOTER_TOP_TAG) }],
  },
}
