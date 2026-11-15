'use client'
import type { ReactNode } from 'react'
import { RichTextMenu } from '@puckeditor/core'

type MenuProps = { children: ReactNode; editor: import('@tiptap/react').Editor | null; editorState: unknown; readOnly: boolean }

/**
 * Safari (and iOS) move focus/selection away from the editor when a toolbar button is pressed, so the command then runs
 * against nothing. Cancelling the default of mousedown/pointerdown on the toolbar keeps the editor's focus and selection in
 * every browser; clicks still fire. Inputs inside the toolbar (none today) are left alone.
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

type Ed = NonNullable<MenuProps['editor']>

function HeadingButton({ editor, level }: { editor: Ed | null; level: 2 | 3 | 4 }) {
  return (
    <RichTextMenu.Control
      icon={<span style={{ fontSize: 12, fontWeight: 700 }}>{`H${level}`}</span>}
      title={`Heading ${level}`}
      active={!!editor?.isActive('heading', { level })}
      disabled={!editor}
      onClick={(e) => {
        e.stopPropagation()
        editor?.chain().focus().toggleHeading({ level }).run()
      }}
    />
  )
}

function LinkButton({ editor }: { editor: Ed | null }) {
  return (
    <RichTextMenu.Control
      icon={<span style={{ fontSize: 12, fontWeight: 700, textDecoration: 'underline' }}>Link</span>}
      title="Link"
      active={!!editor?.isActive('link')}
      disabled={!editor}
      onClick={(e) => {
        e.stopPropagation()
        if (!editor) return
        const current = (editor.getAttributes('link').href as string | undefined) ?? ''
        const entered = window.prompt('Link address (a page on this site like /about, or https://…). Leave empty to remove the link.', current)
        if (entered === null) return
        const href = entered.trim()
        const chain = editor.chain().focus().extendMarkRange('link')
        if (!href) chain.unsetLink().run()
        else chain.setLink({ href: /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : `https://${href}` }).run()
      }}
    />
  )
}

/** Side-panel toolbar: every control is a plain button (no popovers), all Safari-safe. */
export function RichTextToolbar({ children: _default, editor, readOnly: _ro }: MenuProps) {
  return (
    <RichTextMenu>
      <Keep>
        <RichTextMenu.Group>
          <RichTextMenu.Bold />
          <RichTextMenu.Italic />
          <RichTextMenu.Underline />
          <RichTextMenu.Strikethrough />
          <LinkButton editor={editor} />
        </RichTextMenu.Group>
        <RichTextMenu.Group>
          <HeadingButton editor={editor} level={2} />
          <HeadingButton editor={editor} level={3} />
          <HeadingButton editor={editor} level={4} />
        </RichTextMenu.Group>
        <RichTextMenu.Group>
          <RichTextMenu.BulletList />
          <RichTextMenu.OrderedList />
          <RichTextMenu.Blockquote />
          <RichTextMenu.HorizontalRule />
        </RichTextMenu.Group>
        <RichTextMenu.Group>
          <RichTextMenu.AlignLeft />
          <RichTextMenu.AlignCenter />
          <RichTextMenu.AlignRight />
        </RichTextMenu.Group>
      </Keep>
    </RichTextMenu>
  )
}

/** The small bar over selected text in the preview. */
export function RichTextInlineToolbar({ editor }: MenuProps) {
  return (
    <RichTextMenu>
      <Keep>
        <RichTextMenu.Group>
          <RichTextMenu.Bold />
          <RichTextMenu.Italic />
          <RichTextMenu.Underline />
          <RichTextMenu.Strikethrough />
          <LinkButton editor={editor} />
        </RichTextMenu.Group>
      </Keep>
    </RichTextMenu>
  )
}
