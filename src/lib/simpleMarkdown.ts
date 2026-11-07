/** Just enough Markdown for static legal pages: ## / ### headings, "1." ordered lists, paragraphs. No inline markup, no HTML. */
export type MdBlock =
  | { type: 'h2'; text: string; id: string }
  | { type: 'h3'; text: string; id: string }
  | { type: 'ol'; items: string[] }
  | { type: 'p'; lines: string[] }

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function parseSimpleMarkdown(src: string): MdBlock[] {
  return src
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block): MdBlock => {
      const h = /^(#{2,3})\s+(.*)$/.exec(block)
      if (h) return { type: h[1].length === 2 ? 'h2' : 'h3', text: h[2].trim(), id: slug(h[2]) } as MdBlock
      const lines = block.split('\n').map((l) => l.trim())
      if (lines.every((l) => /^\d+\.\s/.test(l))) return { type: 'ol', items: lines.map((l) => l.replace(/^\d+\.\s+/, '')) }
      return { type: 'p', lines }
    })
}
