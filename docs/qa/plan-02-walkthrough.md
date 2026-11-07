# Plan 2 walkthrough (Task 12 Step 5)

- Date: 2026-11-06
- Site: the LAN lab on MoonUnitAlpha, http://moonunitalpha.local:4177 (Netlify is locked out until December)
- Commit: see `~/apps/ccm-lab/DEPLOYED_COMMIT` on the host (Plan 2 work ends at the commit that adds this file)
- Walked through by: Christopher

## Result: passed, except Android (not yet tested)

| Check | iPhone (Safari) | Desktop (Mac) | Windows Edge | Android |
|---|---|---|---|---|
| Header: logo, main nav with current page, Give | ✅ | ✅ | ✅ | not tested |
| Menu sheet (phones): links, Listen / Watch / Give, Close, Esc | ✅ | — | — | not tested |
| Player bar; phone player sheet; market switch; audio plays | ✅ | ✅ | ✅ | not tested |
| Listen Live page | ✅ | ✅ | ✅ | not tested |
| Footer: On your radio, EWTN badge, mission, EIN, FCC public files, Terms of Use | ✅ | ✅ | ✅ | not tested |
| Admin: reorder Navigation, edit Site settings, change shows on next load | — | ✅ | — | — |

Christopher's verdict: "checks out all but android". Header and footer approved earlier the same day.

## Android

The Android emulator on Prometheus couldn't serve as the test: its only system image is Android 13 without Google Play,
so Chrome is stuck at 101 and its GPU process crashed on the lab once audio was enabled (the page itself rendered; the
gate page rendered fine on the first boot). Options: a real Android phone on the Rectory Wi-Fi (preferred; covers real
audio), or a fresh emulator with a current Play image. Automated coverage meanwhile: Playwright `mobile-chrome` (Pixel 7
viewport on Chromium) passes against the lab.

## Changes made during the walkthrough

- Footer reorganized from the eCatholic footer: On your radio band (from Markets; NOLA shows WQNO), mission statement,
  office address and phone, EIN 16-1769732, FCC Public File links (WPYR, WQNO), Terms of Use.
- `/terms` page with CCM's Terms of Use text (moves into a Payload page in Plan 3). The text is dated 2020, names
  catholiccommunityradio.org, and references a Privacy Policy the new site doesn't have yet.
- EWTN Radio Affiliate badge (white PNG from Media) in the On your radio band, editable in Site settings.
