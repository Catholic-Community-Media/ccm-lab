export function qrFilename(path: string, ext: 'png' | 'svg'): string {
  const slug = path.replace(/^\/+|\/+$/g, '').replace(/\/+/g, '-')
  return `ccm-qr-${slug || 'home'}.${ext}`
}
