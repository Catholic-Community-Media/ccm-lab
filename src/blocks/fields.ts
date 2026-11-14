import { buildDirectory, type StaffInput, type StaffSection } from '@/lib/staff/directory'

export type MediaPick = { id: number; url: string; alt: string; width?: number; height?: number; filename: string; mimeType: string }

/** Puck "external" field listing Media items (images or PDFs) from the Payload REST API, newest first. */
export function mediaField(kind: 'image' | 'pdf', label: string) {
  return {
    type: 'external' as const,
    label,
    placeholder: kind === 'image' ? 'Choose an image' : 'Choose a PDF',
    showSearch: true,
    fetchList: async ({ query }: { query: string }): Promise<MediaPick[]> => {
      const p = new URLSearchParams({ limit: '40', depth: '0', sort: '-createdAt' })
      p.set('where[mimeType][like]', kind === 'image' ? 'image/' : 'application/pdf')
      if (query) p.set('where[filename][like]', query)
      const res = await fetch(`/api/media?${p}`, { credentials: 'include' })
      const body = (await res.json()) as { docs?: (MediaPick & { sizes?: { card?: { url?: string } } })[] }
      return (body.docs ?? []).map((d) => ({ id: d.id, url: d.url, alt: d.alt ?? '', width: d.width, height: d.height, filename: d.filename, mimeType: d.mimeType }))
    },
    getItemSummary: (item: MediaPick) => item.filename,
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
