'use client'
import { useEffect, useState } from 'react'

const SCRIPT = 'https://www.zeffy.com/embed/v2/zeffy-embed.js'
type ZeffyWindow = Window & { Zeffy?: { embed?: { init(): void } } }

/**
 * A Zeffy form through Zeffy's own embed script, on the page itself (it sizes the form to fit). Inside a sandboxed
 * frame the script refuses to embed and shows an "Open the form" button instead, so pasted Zeffy code comes here.
 * `path` comes from zeffyFormPath (e.g. /embed/donation-form/slug), never from raw pasted code.
 */
export function ZeffyEmbed({ path, title = 'Donation form' }: { path: string; title?: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const w = window as ZeffyWindow
    // Already loaded (arrived here by an in-site link): ask it to look for new forms.
    if (w.Zeffy?.embed) {
      w.Zeffy.embed.init()
      return
    }
    // On load the script finds every data-zeffy-embed on the page by itself.
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`)
    if (!s) {
      s = document.createElement('script')
      s.src = SCRIPT
      s.async = true
      document.head.appendChild(s)
    }
    const onError = () => setFailed(true)
    s.addEventListener('error', onError)
    return () => s.removeEventListener('error', onError)
  }, [path])
  // Zeffy's own fallback when its script can't load: the plain form frame.
  if (failed) return <iframe className="zeffy-fallback" src={`https://www.zeffy.com${path}`} title={title} allow="payment" height={900} />
  return <div key={path} data-zeffy-embed="" data-form-url={path} />
}
