import type { ReactNode } from 'react'
import { fontVariables } from '@/styles/fonts'
import './screens.css'

/** Full-screen staff screen (no Payload chrome, like the page editor): a bar with ← Home, the title and a hint. */
export function ScreenFrame({ title, hint, children, wide }: { title: string; hint?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`cs cs--full${wide ? ' cs--wide' : ''} ${fontVariables}`}>
      <header className="cs__bar">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="cs__back" href="/admin">← Home</a>
        <div>
          <h1 className="cs__title">{title}</h1>
          {hint ? <p className="cs__lead">{hint}</p> : null}
        </div>
      </header>
      <main className="cs__main">{children}</main>
    </div>
  )
}
