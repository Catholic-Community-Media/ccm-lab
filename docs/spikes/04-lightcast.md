# Spike 4 — Lightcast (2026-11-06)

## Known (from public embed pages)
- Live: `player.php?id=53390&type=live` (Wake Up!).
- Rosary audio VOD playlist: `player.php?id=53412&type=vod`. Its page embeds a JSON `config` with the four items
  (titles, descriptions, thumbnails `st1-fs.cdn01.net/videos/0000843/<id>/thumbs/...`, date Oct 05, 2026).
  No media URLs appear in the page; every duration reads 1151 s (unreliable).
- Item IDs: Glorious 843239, Joyful 843240, Luminous 843241, Sorrowful 843242. Per-item video embeds show a still image.
- The player fetches its sources from an internal, token-signed endpoint. We don't call it (not a public API).

## Decision for Plan 4
- Lightcast shows play in Lightcast's embed, behind a click-to-load facade. Nothing is ingested into `episodes`.
- The Rosary page features today's mysteries (weekday rule) by highlighting that row; the embed is the 53412 playlist.

## Questions sent to Lightcast (Christopher to send; record answers here)
1. Is there a supported API or RSS/JSON feed for a VOD playlist (e.g. 53412) listing items with titles, dates and
   a playable media URL (audio MP3/AAC or HLS)? If yes: auth, rate limits, and terms for use on our website.
2. Can the playlist embed open on a specific item (e.g. `&item=843242`) so the site can start today's mysteries?
3. Is there an endpoint that reports whether live channel 53390 is currently live?
4. For audio-only VOD items, is there an audio-only embed layout (no still-image video frame)?

## Answers
(none yet)
