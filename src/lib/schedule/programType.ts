import type { LocalSlot, Segment, ShowRef } from './types'

export type ProgramType = 'local' | 'partner' | 'ewtn'
export const PROGRAM_TYPES: readonly ProgramType[] = ['local', 'partner', 'ewtn']
/** Key wording (spec §2). */
export const PROGRAM_TYPE_KEY: Record<ProgramType, string> = { local: 'Local programs', partner: 'From our partner networks', ewtn: 'EWTN' }
/** Visually hidden label in each grid cell, so the type is never colour alone (spec §5). */
export const PROGRAM_TYPE_CELL: Record<ProgramType, string> = { local: 'Local program', partner: 'Partner network program', ewtn: 'EWTN program' }
export const EWTN_NETWORK_SLUG = 'ewtn'

export type TypedSegment = Segment & { type: ProgramType }

/** Local unless national; national is a partner when its network is set and is not EWTN (an empty network means EWTN). */
export function showType(show: ShowRef | undefined): ProgramType {
  if (!show || show.kind !== 'national') return 'local'
  return show.networkSlug && show.networkSlug !== EWTN_NETWORK_SLUG ? 'partner' : 'ewtn'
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
