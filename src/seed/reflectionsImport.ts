import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'

// Imports Johnny Hebert's Gospel reflections from the eCatholic PDFs, already converted to Markdown by
// ~/Projects/ccm-ecatholic-archive/extract_reflections.py (front matter: date, citation; body: paragraphs, verse lines
// ending in two spaces). Never Scripture text: the converter drops the Gospel passage, only the citation comes over.
// Stories arrive as "Ready for review" for an editor to check and publish. Safe to re-run: skips a day that already
// has a reflection. Usage: REFLECTIONS_DIR=<dir> npx payload run src/seed/reflectionsImport.ts
const dir = process.env.REFLECTIONS_DIR
if (!dir) throw new Error('Set REFLECTIONS_DIR to the folder of <date>.md files')
const BYLINE = 'Johnny Hebert'
const payload = await getPayload({ config })

const text = (t: string) => ({ type: 'text', version: 1, text: t, format: 0, detail: 0, mode: 'normal', style: '' })
const paragraph = (block: string) => {
  const lines = block.split(/ {2}\n/)
  const children = lines.flatMap((l, i) => (i ? [{ type: 'linebreak', version: 1 }, text(l)] : [text(l)]))
  return { type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children }
}

for (const file of readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.md$/.test(f)).sort()) {
  const src = readFileSync(join(dir, file), 'utf8')
  const m = src.match(/^---\n([\s\S]*?)\n---\n+([\s\S]*)$/)
  if (!m) { console.log(`skipped ${file}: no front matter`); continue }
  const meta = Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  const date = String(meta.date)
  const existing = await payload.find({ collection: 'newsStories', where: { and: [{ type: { equals: 'reflection' } }, { reflectionDate: { greater_than_equal: `${date}T00:00:00.000Z` } }, { reflectionDate: { less_than: `${date}T23:59:59.999Z` } }] }, limit: 1, depth: 0, overrideAccess: true })
  if (existing.docs[0]) { console.log(`kept ${date}: a reflection exists (#${existing.docs[0].id})`); continue }
  const blocks = m[2].trim().split(/\n{2,}/)
  const doc = await payload.create({ collection: 'newsStories', overrideAccess: true, depth: 0, data: {
    type: 'reflection', reflectionDate: `${date}T12:00:00.000Z`, citation: meta.citation, byline: BYLINE, status: 'ready',
    body: { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: blocks.map(paragraph) } },
  } as never })
  console.log(`created ${date} ${meta.citation} (#${doc.id}, ${blocks.length} paragraphs)`)
}
process.exit(0)
