/** Plain text → Lexical state: blank lines split paragraphs, single newlines become line breaks. */
export function textToLexical(text: string) {
  const node = { format: '' as const, indent: 0, version: 1, direction: 'ltr' as const }
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  return { root: { type: 'root', ...node, children: paras.map((p) => ({ type: 'paragraph', ...node, textFormat: 0, textStyle: '',
    children: p.split('\n').flatMap((line, i) => [...(i ? [{ type: 'linebreak', version: 1 }] : []), { type: 'text', text: line, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }]) })) } }
}
