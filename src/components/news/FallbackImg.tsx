'use client'
import { useState } from 'react'

/** A partner's picture, hot-linked; if it fails to load the card shows its plain frame instead of a broken image. */
export function FallbackImg({ src, alt }: { src: string; alt: string }) {
  const [broken, setBroken] = useState(false)
  if (broken) return null
  // eslint-disable-next-line @next/next/no-img-element -- remote partner images on any host; next/image would need every host allow-listed
  return <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
}
