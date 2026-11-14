'use client'
import { useEffect, useRef } from 'react'

/** Inline text input that commits on Enter/blur and cancels on Escape. */
export function RenameInput({ value, label, autoSelect, onDone, className }: { value: string; label: string; autoSelect?: boolean; onDone: (v: string) => void; className?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const cancelled = useRef(false)
  useEffect(() => {
    ref.current?.focus()
    if (autoSelect) ref.current?.select()
  }, [autoSelect])
  return (
    <input
      ref={ref}
      className={`rename ${className ?? ''}`}
      aria-label={label}
      defaultValue={value}
      maxLength={100}
      data-no-drag
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          cancelled.current = true
          e.currentTarget.blur()
        }
      }}
      onBlur={(e) => onDone(cancelled.current ? value : e.currentTarget.value.trim())}
    />
  )
}
