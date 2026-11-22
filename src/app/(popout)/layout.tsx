import '@/styles/tokens.css'
import '@/styles/base.css'
import '@/player/player.css'
import { fontVariables } from '@/styles/fonts'
import { getMarkets, getMusicStation } from '@/lib/getMarkets'
import { PlayerProvider } from '@/player/PlayerProvider'

export const metadata = { title: 'Radio Player — Catholic Community Media', robots: { index: false, follow: false } }
export const revalidate = 3600

export default async function PopoutLayout({ children }: { children: React.ReactNode }) {
  const [markets, music] = await Promise.all([getMarkets(), getMusicStation()])
  return (
    <html lang="en" className={fontVariables}>
      <body style={{ paddingBottom: 0 }}>
        <PlayerProvider markets={markets} music={music}>{children}</PlayerProvider>
      </body>
    </html>
  )
}
