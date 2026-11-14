import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SITE_CHROME_TAG } from '@/lib/siteChromeModel'

const linkFields = [
  { name: 'label', type: 'text' as const, required: true },
  { name: 'href', type: 'text' as const, required: true, admin: { description: 'A site path like /listen, or a full https:// URL' } },
]

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation',
  // Retired: the main menu and the footer link columns are built on the site board. Kept for the one-time seeds.
  admin: { hidden: true },
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [
    { name: 'primary', label: 'Main menu', type: 'array', maxRows: 8, admin: { hidden: true }, fields: linkFields },
    {
      name: 'footerColumns',
      label: 'Footer columns',
      type: 'array',
      maxRows: 4,
      fields: [
        { name: 'heading', type: 'text', required: true },
        { name: 'links', type: 'array', maxRows: 8, fields: linkFields },
      ],
    },
  ],
  hooks: { afterChange: [() => safeRevalidateTag(SITE_CHROME_TAG)] },
}
