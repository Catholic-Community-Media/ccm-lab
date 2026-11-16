import { Extension, Mark, type Editor } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { cleanPastedHtml } from '@/lib/blocks/paste'
import { HIGHLIGHT_NAMES, TEXT_COLOR_NAMES, highlightFromClass, textColorFromClass, type HighlightName, type TextColorName } from '@/styles/richColors'
import { promptForLink } from './richLink'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textColor: { setTextColor: (color: TextColorName) => ReturnType; unsetTextColor: () => ReturnType }
    highlight: { setHighlight: (color: HighlightName) => ReturnType; unsetHighlight: () => ReturnType }
  }
}

/** Brand text colour, stored as <span class="tc-…"> only. */
export const TextColor = Mark.create({
  name: 'textColor',
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el: HTMLElement) => textColorFromClass(el.getAttribute('class')),
        renderHTML: (a: { color?: string | null }) => (a.color ? { class: `tc-${a.color}` } : {}),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span', getAttrs: (el: HTMLElement) => (textColorFromClass(el.getAttribute('class')) ? null : false) }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0]
  },
  addCommands() {
    return {
      setTextColor: (color) => ({ commands }) => commands.setMark(this.name, { color }),
      unsetTextColor: () => ({ commands }) => commands.unsetMark(this.name),
    }
  },
})

/** Brand highlight, stored as <mark class="hl-…"> only. */
export const Highlight = Mark.create({
  name: 'highlight',
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el: HTMLElement) => highlightFromClass(el.getAttribute('class')),
        renderHTML: (a: { color?: string | null }) => (a.color ? { class: `hl-${a.color}` } : {}),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'mark', getAttrs: (el: HTMLElement) => (highlightFromClass(el.getAttribute('class')) ? null : false) }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['mark', HTMLAttributes, 0]
  },
  addCommands() {
    return {
      setHighlight: (color) => ({ commands }) => commands.setMark(this.name, { color }),
      unsetHighlight: () => ({ commands }) => commands.unsetMark(this.name),
    }
  },
})

export const PasteCleanup = Extension.create({
  name: 'pasteCleanup',
  addProseMirrorPlugins() {
    return [new Plugin({ key: new PluginKey('pasteCleanup'), props: { transformPastedHTML: (html: string) => cleanPastedHtml(html) } })]
  },
})

/** Cmd/Ctrl+K: the Link prompt. Cmd/Ctrl+B/I/U come with Puck's bold/italic/underline; Tab/Shift+Tab indent lists (tiptap ListItem). */
export const LinkShortcut = Extension.create({
  name: 'linkShortcut',
  addKeyboardShortcuts() {
    return { 'Mod-k': () => { promptForLink(this.editor); return true } }
  },
})

/** Module-level on purpose: Puck memoises the editor on this array; a new array per render rebuilds it and drops focus. */
export const RICH_EXTENSIONS = [TextColor, Highlight, PasteCleanup, LinkShortcut]

/** Extra editor state for the toolbar, so it re-renders when the cursor moves into a heading, colour or highlight. */
export function richSelector(ctx: { editor: Editor }): Record<string, boolean> {
  const e = ctx.editor
  const out: Record<string, boolean> = { h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }), h4: e.isActive('heading', { level: 4 }) }
  for (const n of TEXT_COLOR_NAMES) out[`tc-${n}`] = e.isActive('textColor', { color: n })
  for (const n of HIGHLIGHT_NAMES) out[`hl-${n}`] = e.isActive('highlight', { color: n })
  return out
}

export const TEXT_STYLES = [
  { value: 'p', label: 'Paragraph' },
  { value: 'h2', label: 'Heading' },
  { value: 'h3', label: 'Subheading' },
  { value: 'h4', label: 'Small heading' },
] as const
export type TextStyle = (typeof TEXT_STYLES)[number]['value']

export function styleAt(editor: Editor | null): TextStyle {
  if (editor) for (const level of [2, 3, 4] as const) if (editor.isActive('heading', { level })) return `h${level}`
  return 'p'
}

export function applyStyle(editor: Editor, style: TextStyle): void {
  const chain = editor.chain().focus()
  if (style === 'p') chain.setParagraph().run()
  else chain.setHeading({ level: Number(style.slice(1)) as 2 | 3 | 4 }).run()
}

/** Character formatting and alignment off, headings back to Paragraph. Links stay (removing one is the Link button's job). */
export function clearFormatting(editor: Editor): void {
  editor.chain().focus().unsetMark('bold').unsetMark('italic').unsetMark('underline').unsetMark('strike').unsetMark('textColor').unsetMark('highlight').unsetTextAlign().setParagraph().run()
}
