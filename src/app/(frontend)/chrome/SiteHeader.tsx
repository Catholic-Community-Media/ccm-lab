import Link from 'next/link'
import type { SiteChrome } from '@/lib/siteChromeModel'
import type { PublicMenu } from '@/lib/site/publicMenu'
import { ChromeLink } from './ChromeLink'
import { HeaderShell } from './HeaderShell'
import { MobileMenu } from './MobileMenu'
import { MegaMenu } from './MegaMenu'
import { QuickLinks } from './QuickLinks'
import './chrome.css'
import './megamenu.css'

export function SiteHeader({ chrome, menu }: { chrome: SiteChrome; menu: PublicMenu }) {
  return (
    <HeaderShell>
      <QuickLinks items={menu.quickLinks} />
      <div className="site-header__inner">
        <Link href="/" className="site-header__brand">
          {/* Phones/tablets: the mark. Desktop: the vertical lockup at the top of the page, the horizontal one once scrolled
              (official 2022 artwork); only one is visible at a time, the link text names the site once. */}
          <span className="visually-hidden">{chrome.orgName}</span>
          <img className="site-header__mark" src="/icons/ccr-logo-512x512.png" alt="" width={44} height={44} />
          <span className="site-header__logos" aria-hidden="true">
            <img className="site-header__wordmark" src="/brand/ccm-logo-horizontal-black.svg" alt="" width={259} height={40} />
            <img className="site-header__vertical" src="/brand/ccm-logo-vertical-black.svg" alt="" width={225} height={88} />
          </span>
        </Link>
        <MegaMenu menu={menu} />
        <ChromeLink link={chrome.quick.give} className="btn btn--give site-header__give" />
        <MobileMenu chrome={chrome} menu={menu} />
      </div>
    </HeaderShell>
  )
}
