import Link from 'next/link'
import type { SiteChrome } from '@/lib/siteChromeModel'
import { ChromeLink } from './ChromeLink'
import { Icon, SOCIAL_LABEL } from '@/components/icons'

export function SiteFooter({ chrome }: { chrome: SiteChrome }) {
  const { contact } = chrome
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Link href="/" className="site-footer__logo">
              {/* Penpot "Logo / Header / White" */}
              <img src="/brand/ccm-logo-horizontal-white.svg" alt="" width={244} height={40} />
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
            <ChromeLink link={chrome.quick.give} />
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

        {chrome.footerColumns.length ? (
          <div className="site-footer__columns">
            {chrome.footerColumns.map((col) => (
              <nav key={col.heading} aria-label={col.heading}>
                <h2>{col.heading}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={`${l.label}-${l.href}`}>
                      <ChromeLink link={l} />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        ) : null}

        <div className="site-footer__legal">
          {chrome.footerNote ? <p>{chrome.footerNote}</p> : null}
          <p>
            © {year} {chrome.legalName}
          </p>
        </div>
      </div>
    </footer>
  )
}
