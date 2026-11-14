'use client'
import { useEffect, useState } from 'react'
import type { StaffSection } from '@/lib/staff/directory'
import type { Width } from '@/lib/blocks/schema'
import { PeopleBlock } from './People'
import { fetchStaffSections, type SectionPick } from './fields'

/** Editor-only: shows the live staff in the preview without storing them in the page layout. */
export function PeoplePreview({ section, title, showHeadings, width }: { section?: SectionPick | null; title?: string; showHeadings?: boolean; width?: Width }) {
  const [sections, setSections] = useState<StaffSection[] | undefined>()
  const key = section?.id != null ? String(section.id) : ''
  useEffect(() => {
    let live = true
    fetchStaffSections(section).then((s) => live && setSections(s)).catch(() => {})
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return <PeopleBlock sections={sections} title={title} showHeadings={showHeadings} width={width} editing />
}
