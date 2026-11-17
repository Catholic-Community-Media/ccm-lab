import type { CustomField } from '@puckeditor/core'
import { MediaFieldControl } from './MediaField'
import { buildDirectory, type StaffInput, type StaffSection } from '@/lib/staff/directory'

export type MediaPick = { id: number; url: string; alt: string; width?: number; height?: number; filename: string; mimeType: string }

/** Puck custom field: the current pick, "Choose from library" and "Upload new" (see MediaField.tsx). Stores a MediaPick. */
export function mediaField(kind: 'image' | 'pdf', label: string): CustomField<MediaPick | null> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, readOnly, id }) => <MediaFieldControl kind={kind} label={label} value={value} onChange={onChange} readOnly={readOnly} id={id} />,
  }
}

export type SectionPick = { id: number | string; name: string }

/** Puck "external" field listing Staff sections; empty means all sections. */
export const staffSectionField = {
  type: 'external' as const,
  label: 'Staff section',
  placeholder: 'All sections',
  fetchList: async (): Promise<SectionPick[]> => {
    const res = await fetch('/api/staffSections?limit=50&sort=_order&depth=0', { credentials: 'include' })
    const body = (await res.json()) as { docs?: SectionPick[] }
    return (body.docs ?? []).map((s) => ({ id: s.id, name: s.name }))
  },
  getItemSummary: (s: SectionPick) => s.name,
}

/** Live staff for the editor preview (the public page gets them through hydrateLayout). */
export async function fetchStaffSections(pick: SectionPick | null | undefined): Promise<StaffSection[]> {
  const [secs, staff] = await Promise.all([
    fetch('/api/staffSections?limit=0&sort=_order&depth=0', { credentials: 'include' }).then((r) => r.json()),
    fetch('/api/staff?limit=0&where[visible][equals]=true&sort=_order&depth=1', { credentials: 'include' }).then((r) => r.json()),
  ])
  type Doc = { photo?: { url?: string | null; sizes?: { thumb?: { url?: string | null } } } | number | null }
  const all = buildDirectory(
    (secs.docs ?? []) as SectionPick[],
    ((staff.docs ?? []) as (StaffInput & Doc)[]).map((p) => ({
      ...p,
      photoUrl: p.photo && typeof p.photo === 'object' ? p.photo.sizes?.thumb?.url || p.photo.url || undefined : undefined,
    })),
  )
  return pick?.id != null ? all.filter((s) => String(s.id) === String(pick.id)) : all
}

export type FormPick = { id: number; title: string }
/** Puck "external" field listing forms (editors and admins can read them). */
export const formPickField = {
  type: 'external' as const,
  label: 'Form',
  placeholder: 'Choose a form',
  fetchList: async (): Promise<FormPick[]> => {
    const res = await fetch('/api/forms?limit=100&sort=title&depth=0&select[title]=true', { credentials: 'include' })
    const body = (await res.json()) as { docs?: FormPick[] }
    return (body.docs ?? []).map((f) => ({ id: f.id, title: f.title }))
  },
  getItemSummary: (f: FormPick) => f.title,
}
