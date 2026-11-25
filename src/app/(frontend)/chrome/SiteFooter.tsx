import Image from 'next/image'
import Link from 'next/link'
import type { Market } from '@/lib/markets'
import type { SiteChrome } from '@/lib/siteChromeModel'
import type { FooterLinks } from '@/lib/site/publicMenu'
import { ChromeLink } from './ChromeLink'
import { MenuLink } from './MenuLink'
import { Icon, SOCIAL_LABEL } from '@/components/icons'

/** `links` are the footer link columns built on the site board (In menu + Hidden cards). */
export function SiteFooter({ chrome, markets, links }: { chrome: SiteChrome; markets: Market[]; links: FooterLinks[] }) {
  const { contact } = chrome
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Link href="/" className="site-footer__logo">
              {/* Official 2022 vertical lockup with tagline, white text (for the navy footer). */}
              <img src="/brand/ccm-logo-vertical-white-tagline.svg" alt="" width={228} height={120} />
              <span className="visually-hidden">{chrome.orgName}</span>
            </Link>
            <p>{chrome.legalName}</p>
          </div>

          {contact.address || contact.email ? (
            <address className="site-footer__contact">
              {contact.address ? <p className="site-footer__address">{contact.address}</p> : null}
              {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : null}
            </address>
          ) : null}

          <div className="site-footer__give">
            <ChromeLink link={chrome.quick.give} noExtIcon />
            {contact.phone ? (
              <a className="site-footer__phone" href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>
                <Icon name="phone" />
                {contact.phone}
              </a>
            ) : null}
          </div>

          {chrome.socials.length ? (
            <ul className="site-footer__social" aria-label="Follow us">
              {chrome.socials.map((s) => (
                <li key={s.platform + s.url}>
                  <a
                    href={s.url}
                    aria-label={SOCIAL_LABEL[s.platform] ?? s.platform}
                    {...(s.platform === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                  >
                    <Icon name={s.platform} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {markets.length ? (
          <section className="site-footer__radio" aria-labelledby="footer-radio-h">
            <h2 id="footer-radio-h">On your radio</h2>
            <ul>
              {markets.map((m) => (
                <li key={m.key}>
                  <b>{m.name}</b>
                  <span>{m.frequencies.join(' · ')}</span>
                </li>
              ))}
            </ul>
            {chrome.affiliate ? <AffiliateBadge badge={chrome.affiliate} /> : null}
          </section>
        ) : null}

        {links.length ? (
          <div className="site-footer__columns">
            {links.map((col, i) => (
              <nav key={`${i}-${col.heading}`} aria-label={col.heading}>
                <h2>{col.heading}</h2>
                <ul>
                  {col.items.map((l, j) => (
                    <li key={`${j}-${l.href}`}>
                      <MenuLink item={l}>{l.label}</MenuLink>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        ) : null}

        <div className="site-footer__legal">
          {chrome.footerMissionHtml ? <div className="site-footer__mission" dangerouslySetInnerHTML={{ __html: chrome.footerMissionHtml }} /> : null}
          {chrome.nonprofitHtml ? <div className="site-footer__nonprofit" dangerouslySetInnerHTML={{ __html: chrome.nonprofitHtml }} /> : null}
          <ul className="site-footer__fineprint">
            <li>
              © {year} {chrome.legalName}
            </li>
            {chrome.ein ? <li>EIN {chrome.ein}</li> : null}
            {chrome.fccPublicFiles.length ? (
              <li className="site-footer__fcc">
                <span>FCC Public File:</span>
                <ul className="site-footer__fcclist">
                  {chrome.fccPublicFiles.map((l) => (
                    <li key={l.href}>
                      <ChromeLink link={l} />
                    </li>
                  ))}
                </ul>
              </li>
            ) : null}
            {chrome.legalLinks.map((l) => (
              <li key={l.href}>
                <ChromeLink link={l} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}

function AffiliateBadge({ badge }: { badge: NonNullable<SiteChrome['affiliate']> }) {
  // The source PNG is ~4.5k px wide; next/image serves a footer-sized copy.
  const width = 220
  const img = (
    <Image src={badge.src} alt={badge.alt} width={width} height={Math.round((width * badge.height) / badge.width)} sizes="220px" />
  )
  return (
    <div className="site-footer__affiliate">
      {badge.href ? (
        <a href={badge.href} target="_blank" rel="noopener noreferrer">
          {img}
        </a>
      ) : (
        img
      )}
    </div>
  )
}
