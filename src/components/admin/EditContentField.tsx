'use client'
import { useDocumentInfo } from '@payloadcms/ui'
import { editorHref } from '@/lib/staff/editorNav'

/** Top of the Pages form: the way into the page editor (layout/content are hidden fields). */
export function EditContentField() {
  const { id } = useDocumentInfo()
  return (
    <div style={{ margin: '0 0 1.5rem' }}>
      {/* Plain <a>: /admin/page-editor is a Payload custom view, so a full navigation is right. */}
      {id ? (
        <a className="btn btn--style-primary btn--size-large" href={editorHref({ kind: 'page', id: Number(id) }, 'form')} style={{ minHeight: 44, textDecoration: 'none' }}>
          Edit page
        </a>
      ) : (
        <p style={{ margin: 0 }}>Save the page first, then edit its content</p>
      )}
    </div>
  )
}
