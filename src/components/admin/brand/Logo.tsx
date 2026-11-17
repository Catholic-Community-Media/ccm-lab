import { fontVariables } from '@/styles/fonts'
import './brand.css'

/** admin.components.graphics.Logo (login screen). */
export function Logo() {
  return (
    <span className={`ccm-brand ccm-brand--logo ${fontVariables}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/ccm-logo-horizontal-black.svg" alt="Catholic Community Media" width={320} height={49} />
      <span className="ccm-brand__tag">Staff</span>
    </span>
  )
}

/** admin.components.graphics.Icon (sidebar / header). */
export function Icon() {
  return (
    <span className="ccm-brand ccm-brand--icon">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/ccm-mark.svg" alt="CCM" width={26} height={26} />
    </span>
  )
}
