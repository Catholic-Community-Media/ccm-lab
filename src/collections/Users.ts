import type { CollectionConfig } from 'payload'
import { ROLES, adminFieldOnly, hasRole, isAdmin } from '@/access/roles'
import { cookieSecure } from '@/lib/cookieSecure'

const selfOrAdmin = ({ req }: { req: { user?: unknown } }) => {
  const user = req.user as { id?: number | string; role?: string } | undefined
  if (!user) return false
  if (hasRole(user, 'admin')) return true
  return { id: { equals: user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', defaultColumns: ['name', 'email', 'role'] },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30,
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
    cookies: { secure: cookieSecure(), sameSite: 'Lax' },
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: selfOrAdmin,
    update: selfOrAdmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // The very first account (created via Payload's create-first-user screen) becomes admin.
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
          if (totalDocs === 0) return { ...data, role: 'admin' }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text' },
    { name: 'photo', type: 'upload', relationTo: 'media', admin: { description: 'Your picture in the top corner of the staff screens. A square photo works best.' } },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      options: ROLES.map((r) => ({ label: r[0].toUpperCase() + r.slice(1), value: r })),
      access: { create: adminFieldOnly, update: adminFieldOnly },
    },
    {
      name: 'pledgeAccess', label: 'Pledge drive access', type: 'checkbox', defaultValue: false, saveToJWT: true,
      admin: { description: 'Lets this person run the pledge drive dashboard. Admins and editors always have it.' },
      access: { create: adminFieldOnly, update: adminFieldOnly },
    },
  ],
}
