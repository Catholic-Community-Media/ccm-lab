import type { CollectionConfig } from 'payload'
import { isAdmin, isLoggedIn } from '@/access/roles'
import { EDIT_ACTIONS, EDIT_TARGETS } from '@/lib/editLog/record'

/**
 * Who saved what in the page editor: Home's "Recently edited" and the picker's "edited … by …".
 * Written only by /api/page-editor/save (overrideAccess); there is no create over REST. Pruned to EDIT_LOG_KEEP rows.
 */
export const EditLog: CollectionConfig = {
  slug: 'editLog',
  labels: { singular: 'Edit', plural: 'Edit log' },
  admin: { hidden: true },
  access: { read: isLoggedIn, create: () => false, update: isAdmin, delete: isAdmin },
  defaultSort: '-updatedAt',
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    { name: 'target', type: 'select', required: true, options: EDIT_TARGETS.map((v) => ({ label: v, value: v })) },
    { name: 'targetId', type: 'number', index: true },
    { name: 'label', type: 'text', required: true },
    { name: 'action', type: 'select', required: true, options: EDIT_ACTIONS.map((v) => ({ label: v, value: v })) },
  ],
}
