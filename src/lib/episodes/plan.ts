import type { ParsedEpisode } from './types'

export type ExistingEpisode = { id: number | string; guid: string; title: string; audioUrl?: string | null; durationSec?: number | null; artworkUrl?: string | null; summary?: string | null }
export type EpisodeWrites = { create: ParsedEpisode[]; update: { id: ExistingEpisode['id']; data: ParsedEpisode }[] }

const changed = (a: ExistingEpisode, b: ParsedEpisode) =>
  a.title !== b.title ||
  (a.audioUrl ?? undefined) !== b.audioUrl ||
  (a.durationSec ?? undefined) !== b.durationSec ||
  (a.artworkUrl ?? undefined) !== b.artworkUrl ||
  (a.summary ?? undefined) !== b.summary

export function planEpisodeWrites(existing: ExistingEpisode[], parsed: ParsedEpisode[]): EpisodeWrites {
  const byGuid = new Map(existing.map((e) => [e.guid, e]))
  const seen = new Set<string>()
  const writes: EpisodeWrites = { create: [], update: [] }
  for (const p of parsed) {
    if (seen.has(p.guid)) continue
    seen.add(p.guid)
    const e = byGuid.get(p.guid)
    if (!e) writes.create.push(p)
    else if (changed(e, p)) writes.update.push({ id: e.id, data: p })
  }
  return writes
}
