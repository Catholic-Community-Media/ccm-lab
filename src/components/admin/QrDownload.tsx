'use client'
import { useState } from 'react'
import { qrFilename } from './qrFilename'

const btn = { minHeight: 44, minWidth: 44 } as const

function save(href: string, filename: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function QrDownload({ path }: { path: string }) {
  const [error, setError] = useState<string | null>(null)
  async function run(ext: 'png' | 'svg') {
    setError(null)
    try {
      const QRCode = (await import('qrcode')).default
      const url = window.location.origin + path
      if (ext === 'png') {
        save(await QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M' }), qrFilename(path, 'png'))
      } else {
        const svg = await QRCode.toString(url, { type: 'svg', margin: 2 })
        const blobUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
        save(blobUrl, qrFilename(path, 'svg'))
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
      }
    } catch (err) {
      setError((err as Error).message || 'Could not make the QR code')
    }
  }
  return (
    <span role="group" aria-label="Download QR code" style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <button type="button" className="btn btn--ghost btn--style-secondary btn--size-small" style={btn} onClick={() => run('png')}>Download QR: PNG</button>
      <button type="button" className="btn btn--ghost btn--style-secondary btn--size-small" style={btn} onClick={() => run('svg')}>Download QR: SVG</button>
      {error ? <span role="alert" style={{ color: '#d13239' }}>{error}</span> : null}
    </span>
  )
}
