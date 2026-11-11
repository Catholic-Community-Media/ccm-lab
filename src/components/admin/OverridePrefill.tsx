'use client'
import { useDocumentInfo, useForm, useFormInitializing } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { TIME_OPTIONS } from '@/lib/schedule/chicago'

const TIMES = new Set(TIME_OPTIONS.map((o) => o.value))
const MARKETS = new Set(['both', 'br', 'nola'])

// Round-trip rejects impossible dates such as 2026-02-31 (Date would roll them over).
const isRealDate = (d: string) => {
  const t = Date.parse(`${d}T12:00:00.000Z`)
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(d)
}

/** Reads ?prefill=1&date&start&end&market&title and fills the new one-off form once. Anything invalid is ignored. */
export function OverridePrefill() {
  const params = useSearchParams()
  const { id } = useDocumentInfo()
  const { dispatchFields, setModified } = useForm()
  const initializing = useFormInitializing()
  const done = useRef(false)
  const prefillTitle = (params.get('title') ?? '').trim()
  const title = !id && params.get('prefill') === '1' && prefillTitle && prefillTitle.length <= 200 ? prefillTitle : null

  useEffect(() => {
    if (initializing || done.current || id || params.get('prefill') !== '1') return
    done.current = true
    const set = (path: string, value: string) => dispatchFields({ type: 'UPDATE', path, value, valid: true, errorMessage: undefined })
    const date = params.get('date') ?? ''
    const start = params.get('start') ?? ''
    const end = params.get('end') ?? ''
    const market = params.get('market') ?? ''
    const t = (params.get('title') ?? '').trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && isRealDate(date)) set('date', `${date}T12:00:00.000Z`)
    if (TIMES.has(start) && start !== '24:00') set('start', start)
    if (TIMES.has(end) && end !== '00:00') set('end', end)
    if (MARKETS.has(market)) set('market', market)
    if (t && t.length <= 200) {
      set('title', t)
      set('note', `Replaces EWTN: ${t}`)
    }
    setModified(true)
  }, [params, id, initializing, dispatchFields, setModified])

  return title ? <p className="field-description"><small>Pre-filled from the EWTN schedule — adjust and save.</small></p> : null
}
