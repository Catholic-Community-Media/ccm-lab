import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidate, safeRevalidateTag } from '@/lib/revalidate'
import { LOCAL_RANKS, LOCAL_WHERE, validMonthDay } from '@/lib/liturgy/local'
import { LITURGY_TAG } from '@/lib/liturgy/types'

const refresh = () => { safeRevalidateTag(LITURGY_TAG); safeRevalidate('/'); safeRevalidate('/today') }

/** Province / diocese / state feasts listed alongside the US calendar on Today in the Church. */
export const LocalObservances: CollectionConfig = {
  slug: 'localObservances',
  labels: { singular: 'Local feast', plural: 'Local feasts' },
  admin: { group: 'Events', useAsTitle: 'name', defaultColumns: ['name', 'month', 'day', 'rank', 'where', 'active'], description: 'Shown alongside the U.S. calendar on Today in the Church. They never replace the day.' },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: { afterChange: [refresh], afterDelete: [refresh] },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 160 },
    { type: 'row', fields: [
      { name: 'month', type: 'number', required: true, min: 1, max: 12 },
      { name: 'day', type: 'number', required: true, min: 1, max: 31,
        validate: (v: number | null | undefined, { siblingData }: { siblingData: unknown }) => {
          const m = (siblingData as { month?: number } | undefined)?.month
          if (v == null || m == null) return true
          return validMonthDay(m, v) || 'That day does not exist in the chosen month.'
        } },
    ] },
    { name: 'rank', type: 'select', required: true, defaultValue: 'memorial', options: LOCAL_RANKS },
    { name: 'where', label: 'Observed in', type: 'select', required: true, options: LOCAL_WHERE.map((w) => ({ label: w, value: w })) },
    { name: 'color', type: 'select', options: [{ label: 'White', value: 'white' }, { label: 'Red', value: 'red' }, { label: 'Violet', value: 'violet' }, { label: 'Rose', value: 'rose' }, { label: 'Green', value: 'green' }] },
    { name: 'note', type: 'text', maxLength: 200 },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
