'use client'
import { useDocumentInfo } from '@payloadcms/ui'
import { editorHref } from '@/lib/staff/editorNav'

/** Top of the Shows form: the way into the page editor for the modules shown between the description and the episodes. */
export function EditShowExtrasField() {
  const { id } = useDocumentInfo()
  return (
    <div style={{ margin: '0 0 1.5rem' }}>
      {/* Plain <a>: /admin/page-editor is a Payload custom view, so a full navigation is right. */}
      {id ? (
        <a className="btn btn--style-primary btn--size-large" href={editorHref({ kind: 'show', id: Number(id) }, 'form')} style={{ minHeight: 44, textDecoration: 'none' }}>
          Edit page
        </a>
      ) : (
        <p style={{ margin: 0 }}>Save the show first, then edit its page</p>
      )}
    </div>
  )
}
