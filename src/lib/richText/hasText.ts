/** True when a Lexical state holds any non-blank text (walks every node; no Payload imports, safe in config graphs). */
export function lexicalHasText(v: unknown): boolean {
  const walk = (nodes: unknown): boolean =>
    Array.isArray(nodes) && nodes.some((n) => {
      const node = n as { text?: unknown; children?: unknown }
      return (typeof node.text === 'string' && node.text.trim() !== '') || walk(node.children)
    })
  return walk((v as { root?: { children?: unknown } } | null)?.root?.children)
}
