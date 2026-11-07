import '@/styles/tokens.css'
import '@/styles/base.css'
import '@/player/player.css'
import { fontVariables } from '@/styles/fonts'
import { getMarkets } from '@/lib/getMarkets'
import { PlayerProvider } from '@/player/PlayerProvider'
import { PlayerBar } from '@/player/PlayerBar'
import { getSiteChrome } from '@/lib/siteChrome'
import { SiteFooter } from './chrome/SiteFooter'
import { SiteHeader } from './chrome/SiteHeader'

export const metadata = {
  title: 'Catholic Community Media — Lab',
  robots: { index: false, follow: false },
}

export const revalidate = 3600

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const [markets, chrome] = await Promise.all([getMarkets(), getSiteChrome()])
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <PlayerProvider markets={markets}>
          <SiteHeader chrome={chrome} />
          {children}
          <SiteFooter chrome={chrome} markets={markets} />
          <PlayerBar />
        </PlayerProvider>
      </body>
    </html>
  )
}
