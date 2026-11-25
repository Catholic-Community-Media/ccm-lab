/** Site settings → Footer: the link columns live on the site board, not here. */
export function FooterBoardNote() {
  return (
    <p style={{ margin: '0 0 1.5rem' }}>
      Footer link columns are edited on the site board:{' '}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/admin/site">Menu &amp; pages</a>.
    </p>
  )
}
