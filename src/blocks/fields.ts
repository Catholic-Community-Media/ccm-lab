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
