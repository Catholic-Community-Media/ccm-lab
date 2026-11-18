'use client'
import { useEffect, useRef, useState } from 'react'

const SCRIPT = 'https://www.zeffy.com/embed/v2/zeffy-embed.js'
type ZeffyWindow = Window & { Zeffy?: { embed?: { init(): void } } }

/**
 * A Zeffy form through Zeffy's own embed script, on the page itself (it sizes the form to fit). Inside a sandboxed
 * frame the script refuses to embed and shows an "Open the form" button instead, so pasted Zeffy code comes here.
 * `path` comes from zeffyFormPath (e.g. /embed/donation-form/slug), never from raw pasted code.
 */
export function ZeffyEmbed({ path, title = 'Donation form' }: { path: string; title?: string }) {
  const [failed, setFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // The document the box is in: the page editor's preview is an iframe, and Zeffy's script only scans its own document.
    const doc = box.current?.ownerDocument ?? document
    const w = (doc.defaultView ?? window) as ZeffyWindow
    // Already loaded (arrived here by an in-site link): ask it to look for new forms.
    if (w.Zeffy?.embed) {
      w.Zeffy.embed.init()
      return
    }
    // On load the script finds every data-zeffy-embed on the page by itself.
    let s = doc.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`)
    if (!s) {
      s = doc.createElement('script')
      s.src = SCRIPT
      s.async = true
      doc.head.appendChild(s)
    }
    const onError = () => setFailed(true)
    s.addEventListener('error', onError)
    return () => s.removeEventListener('error', onError)
  }, [path])
  // Zeffy's own fallback when its script can't load: the plain form frame.
  if (failed) return <iframe className="zeffy-fallback" src={`https://www.zeffy.com${path}`} title={title} allow="payment" height={900} />
  return <div ref={box} key={path} data-zeffy-embed="" data-form-url={path} />
}
