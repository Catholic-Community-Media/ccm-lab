'use client'
import { useFormFields } from '@payloadcms/ui'
import { QrDownload } from './QrDownload'

export function QrField() {
  const url = useFormFields(([fields]) => fields.url?.value) as string | undefined
  const route = useFormFields(([fields]) => fields.route?.value) as string | undefined
  // Pages use `url` (the friendly /<url>, secure pages included); built-in pages use `route`.
  const target = url ? `/${url}` : route || null
  return (
    <div style={{ margin: '0.5rem 0' }}>
      {target ? <QrDownload path={target} /> : <p style={{ margin: '0.5rem 0' }}>Save the page to get its QR code</p>}
    </div>
  )
}
