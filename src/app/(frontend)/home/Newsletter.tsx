import { Button } from '@/components/ui'

/** Newsletter call-out. Until the Mailchimp form address is wired in, the button opens the hosted signup page. */
export function Newsletter({ href }: { href: string }) {
  return (
    <section className="home-newsletter" aria-labelledby="home-newsletter-title">
      <p className="ui-kicker">Keep up with us!</p>
      <h2 id="home-newsletter-title">Receive our Newsletter</h2>
      <p>There&rsquo;s so much good happening at Catholic Community Media. Get on our email list so you won&rsquo;t miss a thing!</p>
      <Button href={href} external variant="ghost" size="lg">Sign me up!</Button>
    </section>
  )
}
