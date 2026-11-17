'use client'
import { useDocumentInfo } from '@payloadcms/ui'

/** Top of the Shows form: the way into the page editor for the modules shown between the description and the episodes. */
export function EditShowExtrasField() {
  const { id } = useDocumentInfo()
  return (
    <div style={{ margin: '0 0 1.5rem' }}>
      {/* Plain <a>: /admin/page-editor is a Payload custom view, so a full navigation is right. */}
      {id ? (
        <a className="btn btn--style-primary btn--size-large" href={`/admin/page-editor?show=${id}`} style={{ minHeight: 44, textDecoration: 'none' }}>
          Edit page extras
        </a>
      ) : (
        <p style={{ margin: 0 }}>Save the show first, then add page extras</p>
      )}
    </div>
  )
}
