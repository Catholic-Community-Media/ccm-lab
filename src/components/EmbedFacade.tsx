'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import './embed.css'

export function EmbedFacade({ src, title, label, aspect = '16/9', poster }: { src: string; title: string; label: string; aspect?: '16/9' | 'audio'; poster?: string }) {
  const [on, setOn] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  useEffect(() => { if (on) iframeRef.current?.focus() }, [on])
  return (
    <div className={`embed embed--${aspect === 'audio' ? 'audio' : 'video'}`}>
      {on ? (
        <iframe ref={iframeRef} src={src} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <button type="button" className="embed__facade" onClick={() => setOn(true)} style={poster ? { backgroundImage: `linear-gradient(rgb(57 84 165 / .85), rgb(57 84 165 / .85)), url("${poster}")` } : undefined}>
          <span className="embed__play" aria-hidden="true"><Icon name="play" /></span>
          <span>{label}</span>
        </button>
      )}
    </div>
  )
}
