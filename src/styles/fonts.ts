import { Barlow, Nunito_Sans } from 'next/font/google'

// C · Signal (docs/design/decision.md)
const heading = Barlow({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-heading-src', display: 'swap' })
const body = Nunito_Sans({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-body-src', display: 'swap' })

export const fontVariables = `${heading.variable} ${body.variable}`
