'use client'

export function PrintButton() {
  return (
    <button type="button" className="btn btn--ghost guide__print" onClick={() => window.print()}>
      Print program guide
    </button>
  )
}
