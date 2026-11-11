# Spike 2 — EWTN radio schedule (2026-11-09)

**Source:** https://www.ewtn.com/radio/schedule — server-rendered HTML (~300 KB). No JSON/XHR needed.

Each program is one block:

    <div class="schedule__entry">
      … <div class="schedule__time" data-kind="entry" data-datetime="2026-11-08T05:00:00Z" data-endtime="2026-11-08T06:00:00Z"></div>
      … <div class="schedule__title">EWTN Live (encore)</div>
      … <div class="schedule__sub-title">Fr. Mitch Pacwa</div>
    </div>

- Times are **UTC instants**; the page formats them client-side in the visitor's zone. We store UTC and render in America/Chicago.
- 2026-11-09 sample: 252 entries, Sun 11/8 00:00 CT → Mon 11/16 23:00 CT, contiguous (no gaps/overlaps), 70 distinct titles.
- Titles carry airing suffixes: `(LIVE)`, `(Encore)`, `(encore)`. Titles contain HTML entities (`&amp;`, `&#39;`).
  Variants of one show exist (`Take 2 with Jerry & Debbie` / `Take 2 w/Jerry & Debbie (Encore)`), so matching uses
  normalization + `aliases[]`.
- robots.txt: `User-agent: * Allow: /`, `Content-Signal: search=yes,ai-train=no,use=reference`. We fetch once a night
  with an identifying user agent to display the schedule. Never used as AI input/training.
- Not needed: `/radio/weekly-grid` (also HTML) and the PDF grid.
- Risk: markup change → the parser returns < 50 entries → the import fails loudly, the previous batch stays, the admin
  shows the error. Fix the parser against a fresh save of the page.
