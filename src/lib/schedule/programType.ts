import type { LocalSlot, Segment, ShowRef } from './types'
import { programTypeOf } from '@/lib/shows/producedBy'

export type ProgramType = 'local' | 'partner' | 'ewtn'
export const PROGRAM_TYPES: readonly ProgramType[] = ['local', 'partner', 'ewtn']
/** Key wording (spec §2). */
export const PROGRAM_TYPE_KEY: Record<ProgramType, string> = { local: 'Local programs', partner: 'From our partner networks', ewtn: 'EWTN' }
/** Visually hidden label in each grid cell, so the type is never colour alone (spec §5). */
export const PROGRAM_TYPE_CELL: Record<ProgramType, string> = { local: 'Local program', partner: 'Partner network program', ewtn: 'EWTN program' }
export { EWTN_NETWORK_SLUG } from '@/lib/shows/producedBy'

export type TypedSegment = Segment & { type: ProgramType }

/** A show's type is its Produced by; no show = local. */
export function showType(show: ShowRef | undefined): ProgramType {
  return programTypeOf(show?.producedBy)
}

/**
 * EWTN import entries are EWTN. A weekly slot takes its show's type (no show = local). The slot is looked up by
 * `refId` because a segment drops the slug of a non-visible show.
 */
export function classifySegment(seg: Segment, slots: LocalSlot[], shows: ShowRef[]): ProgramType {
  if (seg.source === 'ewtn') return 'ewtn'
  const slot = seg.source === 'local' ? slots.find((s) => s.id === seg.refId) : undefined
  const slug = slot ? slot.showSlug : seg.showSlug
  return showType(slug ? shows.find((s) => s.slug === slug) : undefined)
}
