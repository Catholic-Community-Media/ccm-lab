const norm = (s: string) => s.trim().toLowerCase().replace(/^\/+|\/+$/g, '')

/** alias -> target path (e.g. `/italy-2023`). First occurrence wins. */
export function buildAliasMap(rows: { aliases: string[]; target: string }[]): Record<string, string> {
  const map: Record<string, string> = Object.create(null)
  for (const row of rows) {
    for (const a of row.aliases) {
      const k = norm(a)
      if (k && !(k in map)) map[k] = row.target
    }
  }
  return map
}

export function resolvePath(map: Record<string, string>, path: string): string | undefined {
  const k = norm(path)
  return k in map ? map[k] : undefined
}
