import Link from 'next/link'
import type { SiteChrome } from '@/lib/siteChromeModel'
import { ChromeLink } from './ChromeLink'
import { MobileMenu } from './MobileMenu'
import { PrimaryNav } from './PrimaryNav'
import './chrome.css'

export function SiteHeader({ chrome }: { chrome: SiteChrome }) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="site-header__brand">
          {/* Mark on phones and tablets, horizontal wordmark (from Penpot "Logo / Header / Black") on desktop. */}
          <img className="site-header__mark" src="/icons/ccr-logo-512x512.png" alt={chrome.orgName} width={44} height={44} />
          <img className="site-header__wordmark" src="/brand/ccm-logo-horizontal-black.svg" alt={chrome.orgName} width={244} height={40} />
        </Link>
        <PrimaryNav links={chrome.primary} />
        <ChromeLink link={chrome.quick.give} className="btn btn--give site-header__give" />
        <MobileMenu chrome={chrome} />
      </div>
    </header>
  )
}
