import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { buildDirectory, STAFF_TAG, type StaffSection } from './directory'

const photoUrl = (photo: unknown): string | undefined => {
  if (!photo || typeof photo !== 'object') return undefined
  const m = photo as { url?: string | null; sizes?: { thumb?: { url?: string | null } } }
  return m.sizes?.thumb?.url || m.url || undefined
}

export const getStaffDirectory = unstable_cache(
  async (): Promise<{ heading: string; sections: StaffSection[] }> => {
    const payload = await getPayload({ config })
    const page = { pagination: false as const, limit: 0, sort: '_order' }
    const [heading, sections, people] = await Promise.all([
      payload.findGlobal({ slug: 'staffPage', depth: 0 }),
      payload.find({ collection: 'staffSections', depth: 0, ...page }),
      payload.find({ collection: 'staff', depth: 1, where: { visible: { equals: true } }, ...page }),
    ])
    return {
      heading: heading.heading || 'Our Staff',
      sections: buildDirectory(
        sections.docs.map((s) => ({ id: s.id, name: s.name })),
        people.docs.map((p) => ({ ...p, section: typeof p.section === 'object' ? p.section?.id : p.section, photoUrl: photoUrl(p.photo) })),
      ),
    }
  },
  ['staff-directory'],
  { tags: [STAFF_TAG], revalidate: 3600 },
)
