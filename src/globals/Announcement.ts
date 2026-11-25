import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { ANNOUNCEMENT_ICONS } from '@/lib/announcement/iconOptions'
import { ANNOUNCEMENT_TONES } from '@/lib/announcement/toneOptions'
import { ANNOUNCEMENT_TAG } from '@/lib/announcement/types'
import { ANNOUNCEMENT_LABEL, recordEdit, type EditLogPayload } from '@/lib/editLog/record'
import { safeRevalidateTag } from '@/lib/revalidate'
import { lexicalHasText } from '@/lib/richText/hasText'
import { simpleTextEditor } from '@/lib/richText/simpleEditor'

type Sib = { siblingData?: Record<string, unknown> }
export const validateAnnouncementText = (v: unknown, { siblingData }: Sib) =>
  siblingData?.enabled === true && !lexicalHasText(v) ? 'Type the announcement, or untick Show announcement.' : true
export const validateEnds = (v: unknown, { siblingData }: Sib) => {
  const s = typeof siblingData?.startsAt === 'string' ? Date.parse(siblingData.startsAt) : NaN
  const e = typeof v === 'string' ? Date.parse(v) : NaN
  return Number.isFinite(s) && Number.isFinite(e) && e <= s ? 'Ends must be after Starts.' : true
}
const when = { pickerAppearance: 'dayAndTime', timeIntervals: 15 } as const

/** The notice under the header (Plan 18). Replaces the footer-top page-editor strip (footerTop global, now unread). */
export const Announcement: GlobalConfig = {
  slug: 'announcement',
  label: 'Announcement bar',
  access: { read: () => true, update: isEditorOrAdmin },
  admin: { group: 'Website', description: 'Shows under the header on every page.' },
  fields: [
    { name: 'enabled', label: 'Show announcement', type: 'checkbox', defaultValue: false },
    { name: 'text', label: 'Text', type: 'richText', editor: simpleTextEditor, validate: validateAnnouncementText as never },
    { name: 'icon', label: 'Icon', type: 'select', required: true, defaultValue: 'none', options: ANNOUNCEMENT_ICONS.map((i) => ({ label: i.label, value: i.value })),
      admin: { components: { Field: '/components/admin/announcement/IconPickerField#IconPickerField' } } },
    { name: 'tone', label: 'Style', type: 'select', required: true, defaultValue: 'info', options: ANNOUNCEMENT_TONES.map((t) => ({ label: t.label, value: t.value })),
      admin: { components: { Field: '/components/admin/announcement/ToneSwatchField#ToneSwatchField' } } },
    { type: 'row', fields: [
      { name: 'startsAt', label: 'Starts', type: 'date', admin: { width: '50%', date: when, description: 'Leave empty to show until you turn it off.' } },
      { name: 'endsAt', label: 'Ends', type: 'date', validate: validateEnds as never, admin: { width: '50%', date: when, description: 'Leave empty to show until you turn it off.' } },
    ] },
    { name: 'hideDuringPledge', label: 'Hide during pledge drive', type: 'checkbox', defaultValue: true },
  ],
  hooks: {
    afterChange: [async ({ req }) => {
      safeRevalidateTag(ANNOUNCEMENT_TAG)
      if (!req.user) return
      try {
        await recordEdit(req.payload as unknown as EditLogPayload, { user: req.user.id, target: 'announcement', targetId: null, label: ANNOUNCEMENT_LABEL, action: 'publish' }, { req })
      } catch (err) {
        req.payload.logger.error(`edit log write failed: ${err instanceof Error ? err.message : err}`)
      }
    }],
  },
}
