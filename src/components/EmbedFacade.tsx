'use client'
import { useState } from 'react'
import { Icon } from '@/components/icons'

export function EmbedFacade({ src, title, label, aspect = '16/9', poster }: { src: string; title: string; label: string; aspect?: '16/9' | 'audio'; poster?: string }) {
  const [on, setOn] = useState(false)
  return (
    <div className={`embed embed--${aspect === 'audio' ? 'audio' : 'video'}`}>
      {on ? (
        <iframe src={src} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <button type="button" className="embed__facade" onClick={() => setOn(true)} style={poster ? { backgroundImage: `url(${poster})` } : undefined}>
          <span className="embed__play" aria-hidden="true"><Icon name="play" /></span>
          <span>{label}</span>
        </button>
      )}
    </div>
  )
}
