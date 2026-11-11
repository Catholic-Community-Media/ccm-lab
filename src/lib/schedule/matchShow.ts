import type { ShowRef } from './types'

export function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .replace(/\bw\//g, 'with ')
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the /, '')
}

export function matchShow(title: string, shows: ShowRef[]): ShowRef | undefined {
  const n = normalizeTitle(title)
  return shows.find((s) => normalizeTitle(s.name) === n) ?? shows.find((s) => s.aliases.some((a) => normalizeTitle(a) === n))
}
