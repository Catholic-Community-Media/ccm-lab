import '@/styles/tokens.css'
import '@/styles/base.css'
import '@/components/ui/ui.css'
import '@/player/player.css'
import { fontVariables } from '@/styles/fonts'
import { getMarkets, getMusicStation } from '@/lib/getMarkets'
import { PlayerProvider } from '@/player/PlayerProvider'
import { PlayerBar } from '@/player/PlayerBar'
import { getSiteChrome } from '@/lib/siteChrome'
import { getPublicMenu } from '@/lib/site/queries'
import { withGiveButton } from '@/lib/siteChromeModel'
import { FooterTop } from './chrome/FooterTop'
import { SiteFooter } from './chrome/SiteFooter'
import { SiteHeader } from './chrome/SiteHeader'

export const metadata = {
  title: 'Catholic Community Media — Lab',
  robots: { index: false, follow: false },
}

export const revalidate = 3600

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const [markets, music, siteChrome, menu] = await Promise.all([getMarkets(), getMusicStation(), getSiteChrome(), getPublicMenu()])
  const chrome = withGiveButton(siteChrome, menu.give.main)
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <PlayerProvider markets={markets} music={music}>
          <SiteHeader chrome={chrome} menu={menu} />
          {children}
          <FooterTop />
          <SiteFooter chrome={chrome} markets={markets} links={menu.footer} />
          <PlayerBar apps={chrome.apps} />
        </PlayerProvider>
      </body>
    </html>
  )
}
