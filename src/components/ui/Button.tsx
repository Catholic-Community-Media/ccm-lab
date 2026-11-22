import Link from 'next/link'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Common = { variant?: 'primary' | 'give' | 'live' | 'ghost'; size?: 'md' | 'lg'; className?: string; children: ReactNode }
type AsLink = Common & { href: string; external?: boolean }
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined }

/** One button scale for the whole site (44px minimum, 56px for `lg`). Renders a link when `href` is set. */
export function Button(props: AsLink | AsButton) {
  const { variant = 'primary', size = 'md', className, children } = props
  const cls = `ui-btn ui-btn--${variant}${size === 'lg' ? ' ui-btn--lg' : ''}${className ? ` ${className}` : ''}`
  if (props.href !== undefined) {
    // Internal links go through next/link so the persistent player keeps playing.
    if (!(props as AsLink).external) return <Link className={cls} href={props.href}>{children}</Link>
    return (
      <a className={cls} href={props.href} target="_blank" rel="noopener noreferrer">
        {children}
        <span className="visually-hidden"> (opens in new tab)</span>
      </a>
    )
  }
  const { variant: _v, size: _s, className: _c, children: _ch, href: _h, ...rest } = props as AsButton
  return (
    <button type="button" {...rest} className={cls}>
      {children}
    </button>
  )
}
