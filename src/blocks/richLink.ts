import type { Editor } from '@tiptap/core'

/** Asks for a link address (window.prompt: no popover, Safari-safe) and sets or removes the link on the selection. */
export function promptForLink(editor: Editor): void {
  const current = (editor.getAttributes('link').href as string | undefined) ?? ''
  const entered = window.prompt('Link address (a page on this site like /about, or https://…). Leave empty to remove the link.', current)
  if (entered === null) return
  const href = entered.trim()
  const chain = editor.chain().focus().extendMarkRange('link')
  if (!href) chain.unsetLink().run()
  else chain.setLink({ href: /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : `https://${href}` }).run()
}
