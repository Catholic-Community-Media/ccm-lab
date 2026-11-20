import '@/styles/tokens.css'
import '@/styles/base.css'
import { fontVariables } from '@/styles/fonts'

export const metadata = {
  title: 'Catholic Community Media — Lab',
  robots: { index: false, follow: false },
}

// Standalone root layout: no PlayerProvider and no database reads, so an outage can't break the gate page.
export default function GateLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body style={{ paddingBottom: 0 }}>
        <div className="gate">
          <picture>
            <source media="(prefers-color-scheme: dark)" srcSet="/brand/ccm-logo-horizontal-white.svg" width={252} height={40} />
            <img src="/brand/ccm-logo-horizontal-black.svg" alt="Catholic Community Media" width={259} height={40} className="gate__logo" />
          </picture>
          {children}
        </div>
      </body>
    </html>
  )
}
