import type { CollectionConfig, Where } from 'payload'
import { ValidationError } from 'payload'
import { adminFieldOnly, hasRole, isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { aliasesField } from '@/lib/site/pathFields'
import { findPathOwner } from '@/lib/site/pathTaken'
import { isReserved, isValidUrlSegment, slugifyUrl } from '@/lib/site/paths'
import { adminBlocksChanged } from '@/lib/blocks/adminGuard'
import { validateLayout } from '@/lib/blocks/layout'
import { sanitizeLayout } from '@/lib/blocks/sanitize'
import { hashPassword } from '@/lib/site/secure'
import { parseHeadCode } from '@/lib/site/headCode'
import { PAGE_STATES } from '@/lib/site/states'

const isSecure = (d: { kind?: string } | undefined) => d?.kind === 'secure'
const revalidate = () => {
  safeRevalidateTag('pages')
  safeRevalidateTag('aliases')
  safeRevalidateTag('site-menu')
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: { useAsTitle: 'name', group: 'Site', defaultColumns: ['name', 'url', 'state', 'kind', 'updatedAt'] },
  versions: { drafts: true, maxPerDoc: 25 },
  access: {
    read: ({ req }) =>
      hasRole(req.user as { role?: string } | null, 'admin', 'editor') ? true : ({ and: [{ state: { not_equals: 'off' } }, { _status: { equals: 'published' } }, { kind: { not_equals: 'secure' } }] } as Where),
    readVersions: isEditorOrAdmin,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    {
      name: 'kind', type: 'select', required: true, defaultValue: 'page',
      options: [{ label: 'Page', value: 'page' }, { label: 'Secure page', value: 'secure' }],
    },
    { name: 'menuLabel', type: 'text', required: true, label: 'Menu label' },
    { name: 'name', type: 'text', required: true, label: 'Page name' },
    {
      name: 'url', type: 'text', required: true, unique: true, index: true,
      admin: { description: 'The address of the page, e.g. 2023-italy-pilgrimage. Filled in from the page name if left empty.' },
      validate: async (v: unknown, { req, id, data }: { req: any; id?: number | string; data?: any }) => {
        const s = String(v ?? '')
        if (!s && data?._status === 'draft') return true
        if (!isValidUrlSegment(s)) return 'Use lowercase letters, numbers and single hyphens, e.g. 2023-italy-pilgrimage'
        if (isReserved(s)) return `“/${s}” belongs to a built-in page`
        const owner = await findPathOwner(req.payload, s, { collection: 'pages', id })
        return owner ? `“/${s}” is already used by another page` : true
      },
    },
    { name: 'qr', type: 'ui', admin: { components: { Field: '/components/admin/QrField#QrField' } } },
    { name: 'state', type: 'select', required: true, defaultValue: 'off', options: PAGE_STATES },
    { name: 'bannerImage', type: 'upload', relationTo: 'media', admin: { description: '1920 × 442; shown cropped at the focal point' } },
    { name: 'showHeading', type: 'checkbox', defaultValue: true, label: 'Show page name as heading' },
    { name: 'searchDescription', type: 'textarea', maxLength: 160 },
    { name: 'tabTitle', type: 'text', admin: { description: 'Browser-tab title (defaults to the page name)' } },
    aliasesField('pages'),
    {
      name: 'headCode', type: 'code', admin: { language: 'html' },
      access: { update: adminFieldOnly, create: adminFieldOnly },
      validate: (v: unknown) => {
        if (!v) return true
        const r = parseHeadCode(String(v))
        return 'error' in r ? r.error : true
      },
    },
    {
      name: 'secure', type: 'group', admin: { condition: (d) => isSecure(d) },
      fields: [
        { name: 'mode', type: 'select', defaultValue: 'staff', options: [{ label: 'Staff sign-in', value: 'staff' }, { label: 'Shared password', value: 'password' }] },
        {
          name: 'roles', type: 'select', hasMany: true, defaultValue: ['admin', 'editor'],
          options: ['admin', 'editor', 'events', 'volunteer'],
          admin: { condition: (_, s) => s?.mode !== 'password' },
        },
        {
          name: 'password', type: 'text', virtual: true,
          admin: { condition: (_, s) => s?.mode === 'password', description: 'Set or change the shared password. Leave blank to keep the current one.' },
        },
        { name: 'passwordHash', type: 'text', access: { read: () => false }, admin: { hidden: true } },
      ],
    },
    { name: 'layout', type: 'json', admin: { hidden: true } },
    { name: 'content', type: 'richText', admin: { hidden: true, description: 'Legacy rich text, converted into the layout (Plan 7b).' } },
  ],
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (data && data.url === '') data.url = undefined
        if (data && operation === 'create' && !data.url && data.name) data.url = slugifyUrl(String(data.name))
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc, req }) => {
        if (!data || data.layout === undefined) return data
        if (data.layout === null) {
          if (req.user && !hasRole(req.user as { role?: string } | null, 'admin')) {
            const old = originalDoc?.layout ? validateLayout(originalDoc.layout) : null
            if (adminBlocksChanged(null, old?.ok ? old.layout : null)) {
              throw new ValidationError({ errors: [{ path: 'layout', message: 'Only admins can add or change Embed modules' }] })
            }
          }
          return data
        }
        const r = validateLayout(data.layout)
        if (!r.ok) throw new ValidationError({ errors: [{ path: 'layout', message: r.error }] })
        const prev = originalDoc?.layout ? validateLayout(originalDoc.layout) : null
        // Seeds and scripts run without req.user and are trusted.
        if (req.user && !hasRole(req.user as { role?: string } | null, 'admin') && adminBlocksChanged(r.layout, prev?.ok ? prev.layout : null)) {
          throw new ValidationError({ errors: [{ path: 'layout', message: 'Only admins can add or change Embed modules' }] })
        }
        data.layout = sanitizeLayout(r.layout)
        return data
      },
      async ({ data, originalDoc }) => {
        const secure = data?.secure
        if (secure?.password) {
          secure.passwordHash = await hashPassword(String(secure.password))
          secure.password = ''
        } else if (secure && !secure.passwordHash && originalDoc?.secure?.passwordHash) {
          secure.passwordHash = originalDoc.secure.passwordHash
        }
        if (data?.kind === 'secure' && secure?.mode === 'password' && !secure.passwordHash && data._status !== 'draft') {
          throw new ValidationError({ errors: [{ path: 'secure.password', message: 'Set a password' }] })
        }
        return data
      },
    ],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
}
