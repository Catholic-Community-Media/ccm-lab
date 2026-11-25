'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import './embed.css'

/**
 * Click-to-load player. `poster` is the video's still (or stills, sharpest first): shown full strength like YouTube's own
 * thumbnail, with a play button and the label over a light shade at the bottom. A still that fails, or is YouTube's 120 px
 * "no such size" placeholder, falls back to the next; none left = the brand fill.
 */
export function EmbedFacade({ src, title, label, aspect = '16/9', poster }: { src: string; title: string; label: string; aspect?: '16/9' | 'audio'; poster?: string | string[] }) {
  const [on, setOn] = useState(false)
  const [n, setN] = useState(0)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const stills = poster ? (Array.isArray(poster) ? poster : [poster]) : []
  const still = stills[n]
  const tooSmall = (img: HTMLImageElement) => img.naturalWidth > 0 && img.naturalWidth <= 120
  useEffect(() => { if (on) iframeRef.current?.focus() }, [on])
  // A still that settled before hydration fired no React events: check it once mounted.
  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && (img.naturalWidth === 0 || tooSmall(img))) setN((i) => i + 1)
  }, [still])
  return (
    <div className={`embed embed--${aspect === 'audio' ? 'audio' : 'video'}`}>
      {on ? (
        <iframe ref={iframeRef} src={src} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <button type="button" className={`embed__facade${still ? ' embed__facade--still' : ''}`} onClick={() => setOn(true)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {still ? <img ref={imgRef} key={still} className="embed__still" src={still} alt="" loading="lazy" onError={() => setN((i) => i + 1)} onLoad={(e) => { if (tooSmall(e.currentTarget)) setN((i) => i + 1) }} /> : null}
          <span className="embed__play" aria-hidden="true"><Icon name="play" /></span>
          <span className="embed__label">{label}</span>
        </button>
      )}
    </div>
  )
}
