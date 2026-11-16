'use client'
import { createUsePuck, RichTextMenu } from '@puckeditor/core'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Editor } from '@tiptap/core'
import { HIGHLIGHTS, TEXT_COLORS, type HighlightName, type TextColorName } from '@/styles/richColors'
import { TEXT_STYLES, applyStyle, clearFormatting, styleAt, type TextStyle } from './richExtensions'
import { promptForLink } from './richLink'

type MenuProps = { children: ReactNode; editor: Editor | null; editorState: unknown; readOnly: boolean }

const usePuckStore = createUsePuck()

/**
 * Safari (and iOS) move focus/selection away from the editor when a toolbar button is pressed, so the command then runs
 * against nothing. Cancelling the default of mousedown/pointerdown on the toolbar keeps the editor's focus and selection in
 * every browser; clicks still fire. The Text style <select> is left alone (it must open); its change re-focuses the editor,
 * which still holds its selection.
 */
const keepEditorFocus = (e: { target: EventTarget; preventDefault: () => void }) => {
  if ((e.target as HTMLElement).closest?.('input, textarea, select')) return
  e.preventDefault()
}

function Keep({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'contents' }} onMouseDownCapture={keepEditorFocus} onPointerDownCapture={keepEditorFocus}>
      {children}
    </div>
  )
}

const Glyph = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <span className="pe-rt-glyph" style={style}>{children}</span>

function StyleSelect({ editor }: { editor: Editor | null }) {
  return (
    <select className="pe-rt-style" aria-label="Text style" title="Text style" value={styleAt(editor)} disabled={!editor}
      onChange={(e) => { if (editor) applyStyle(editor, e.target.value as TextStyle) }}>
      {TEXT_STYLES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
    </select>
  )
}

function LinkButton({ editor }: { editor: Editor | null }) {
  return (
    <RichTextMenu.Control icon={<Glyph style={{ textDecoration: 'underline' }}>Link</Glyph>} title="Link" active={!!editor?.isActive('link')} disabled={!editor}
      onClick={(e) => { e.stopPropagation(); if (editor) promptForLink(editor) }} />
  )
}

type Option = { id: string; label: string; hint?: string; swatch: string | null; active: boolean }

/** Colour / highlight picker: a toggle that opens a row of named swatches inside the toolbar (no popover, nothing portaled). */
function Swatches({ editor, kind }: { editor: Editor | null; kind: 'text' | 'highlight' }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const rowId = useId()
  useEffect(() => {
    const b = wrap.current?.querySelector('button')
    if (!b) return
    b.setAttribute('aria-expanded', String(open))
    if (open) b.setAttribute('aria-controls', rowId)
    else b.removeAttribute('aria-controls')
  })
  const title = kind === 'text' ? 'Text colour' : 'Highlight'
  const options: Option[] = kind === 'text'
    ? TEXT_COLORS.map((c) => ({ id: c.name, label: c.label, hint: c.hint, swatch: c.light, active: c.name === 'default' ? !editor?.isActive('textColor') : !!editor?.isActive('textColor', { color: c.name }) }))
    : [
        { id: 'none', label: 'None', swatch: null, active: !editor?.isActive('highlight') },
        ...HIGHLIGHTS.map((h) => ({ id: h.name, label: h.label, swatch: h.light.fill, active: !!editor?.isActive('highlight', { color: h.name }) })),
      ]
  const pick = (id: string) => {
    if (!editor) return
    const chain = editor.chain().focus()
    if (kind === 'text') (id === 'default' ? chain.unsetTextColor() : chain.setTextColor(id as TextColorName)).run()
    else (id === 'none' ? chain.unsetHighlight() : chain.setHighlight(id as HighlightName)).run()
    setOpen(false)
  }
  const icon = kind === 'text'
    ? <Glyph style={{ borderBottom: '3px solid #1f2f66', fontWeight: 700 }}>A</Glyph>
    : <Glyph style={{ background: '#ffe08a', color: '#0b1220', padding: '0 3px', fontWeight: 700 }}>H</Glyph>
  return (
    <>
      {/* Puck's Control drops unknown props, so the toggle's ARIA state is set on its button here. */}
      <span ref={wrap} style={{ display: 'contents' }}>
        <RichTextMenu.Control icon={icon} title={title} active={open} disabled={!editor} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }} />
      </span>
      {open ? (
        <span id={rowId} className="pe-rt-swatches" role="group" aria-label={title}>
          {options.map((o) => (
            <button key={o.id} type="button" className="pe-rt-swatch" title={o.hint ? `${o.label} (${o.hint})` : o.label} aria-pressed={o.active}
              onClick={(e) => { e.stopPropagation(); pick(o.id) }}>
              <span className="pe-rt-swatch__chip" style={{ background: o.swatch ?? 'transparent' }} aria-hidden="true" />
              {o.label}
            </button>
          ))}
        </span>
      ) : null}
    </>
  )
}

function ListIndent({ editor }: { editor: Editor | null }) {
  return (
    <>
      <RichTextMenu.Control icon={<Glyph>⇤</Glyph>} title="Outdent" disabled={!editor?.can().liftListItem('listItem')}
        onClick={(e) => { e.stopPropagation(); editor?.chain().focus().liftListItem('listItem').run() }} />
      <RichTextMenu.Control icon={<Glyph>⇥</Glyph>} title="Indent" disabled={!editor?.can().sinkListItem('listItem')}
        onClick={(e) => { e.stopPropagation(); editor?.chain().focus().sinkListItem('listItem').run() }} />
    </>
  )
}

/** Undo/Redo use the editor's own history (Puck's), the same one Cmd/Ctrl+Z already drives. */
function HistoryButtons() {
  const history = usePuckStore((s) => s.history)
  return (
    <>
      <RichTextMenu.Control icon={<Glyph>↶</Glyph>} title="Undo" disabled={!history.hasPast} onClick={(e) => { e.stopPropagation(); history.back() }} />
      <RichTextMenu.Control icon={<Glyph>↷</Glyph>} title="Redo" disabled={!history.hasFuture} onClick={(e) => { e.stopPropagation(); history.forward() }} />
    </>
  )
}

/** One toolbar for the side panel and the inline bar over selected text (inline: no lists, alignment or undo). */
function Toolbar({ editor, inline }: { editor: Editor | null; inline: boolean }) {
  return (
    <RichTextMenu>
      <Keep>
        <RichTextMenu.Group>
          <StyleSelect editor={editor} />
        </RichTextMenu.Group>
        <RichTextMenu.Group>
          <RichTextMenu.Bold />
          <RichTextMenu.Italic />
          <RichTextMenu.Underline />
          <RichTextMenu.Strikethrough />
          <LinkButton editor={editor} />
        </RichTextMenu.Group>
        <RichTextMenu.Group>
          <Swatches editor={editor} kind="text" />
          <Swatches editor={editor} kind="highlight" />
          <RichTextMenu.Control icon={<Glyph>T<sub>x</sub></Glyph>} title="Clear formatting" disabled={!editor}
            onClick={(e) => { e.stopPropagation(); if (editor) clearFormatting(editor) }} />
        </RichTextMenu.Group>
        {inline ? null : (
          <>
            <RichTextMenu.Group>
              <RichTextMenu.BulletList />
              <RichTextMenu.OrderedList />
              <ListIndent editor={editor} />
              <RichTextMenu.Blockquote />
              <RichTextMenu.HorizontalRule />
            </RichTextMenu.Group>
            <RichTextMenu.Group>
              <RichTextMenu.AlignLeft />
              <RichTextMenu.AlignCenter />
              <RichTextMenu.AlignRight />
            </RichTextMenu.Group>
            <RichTextMenu.Group>
              <HistoryButtons />
            </RichTextMenu.Group>
          </>
        )}
      </Keep>
    </RichTextMenu>
  )
}

/** Side-panel toolbar (sticky at the top of the panel while typing in a long module). */
export function RichTextToolbar({ editor }: MenuProps) {
  return <Toolbar editor={editor} inline={false} />
}

/** The small bar over selected text in the preview. */
export function RichTextInlineToolbar({ editor }: MenuProps) {
  return <Toolbar editor={editor} inline />
}
