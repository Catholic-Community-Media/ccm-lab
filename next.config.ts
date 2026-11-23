import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Dev-only: the "N" badge sits over the fixed player bar and blocks clicks (incl. e2e).
  devIndicators: false,
  serverExternalPackages: ['romcal', '@romcal/calendar.united-states'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.podbean.com' },
      { protocol: 'https', hostname: '**.ytimg.com' },
    ],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      { pathname: '/api/news-image/**' },
    ],
  },
  async headers() {
    return [
      { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/secure/:path*', headers: [{ key: 'Cache-Control', value: 'private, no-store' }] },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
