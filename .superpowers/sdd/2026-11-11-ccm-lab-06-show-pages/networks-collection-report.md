# Networks collection (replaces e12ef1e select)

## Changes
- src/collections/Networks.ts (new): name (unique), slug (unique, ^[a-z0-9-]+$, beforeValidate fills from slugify(name) on create if blank), attributionName, website (https only). read public; create/update/delete isEditorOrAdmin; afterChange/afterDelete -> safeRevalidateTag(SHOWS_TAG). No admin group (Shows has none). Registered in src/payload.config.ts.
- src/collections/Shows.ts: `network` is now relationship -> networks (hasMany false, label Network, national only, description as specified, allowCreate default). networkName removed. ewtnSlug/ewtnFill/ewtnRecent/ewtnFetchedAt conditions.
- src/lib/shows/network.ts: isEwtnNetwork, isEwtnShow (national AND (empty OR slug==='ewtn')), attributionLine. EWTN (none, or EWTN network) -> attributionName or fallback "EWTN Global Catholic Radio"; others -> A/An ${attributionName||name} program. networkShortName/networkLabel removed.
- src/lib/episodes/types.ts: NetworkSummary; ShowSummary.network?: NetworkSummary; networkName removed. queries.ts: toNetwork(); getVisibleShows/getShowBySlug already depth 1.
- src/lib/shows/archiveLink.ts: rule 1 uses isEwtnShow; rule 4: href = externalUrl || network.website, label `More from ${network?.name ?? 'EWTN'} →`.
- src/lib/shows/ewtnSync.ts: stubs no longer set network; refreshEwtnRecent and fillFromEwtn read at depth 1 and use isEwtnNetwork (fill throws "Fill from EWTN is only for EWTN programs" -> 400 via existing endpoint regex).
- shows/[slug]/page.tsx: isEwtnShow for EWTN episodes.
- src/seed/networks.ts (new, upsert by slug, EWTN + Ave Maria Radio). deploy/DEPLOY.md documents it (safe for prod, run before shows seed).
- src/seed/shows.ts: Kresta moved out of the production SHOWS list into the SEED_E2E fixtures (it was a real-seed entry in e12ef1e); it uses `networkSlug: 'ave-maria-radio'`, resolved to the network id; errors clearly if networks seed not run.

## Migration
Deleted 20261111_203739_show_network.{ts,json} + index entry. New src/migrations/20261111_205528_show_networks.{ts,json} (registered in index.ts): CREATE TABLE networks (id, name, slug, attribution_name, website, timestamps); shows.network_id integer + FK ON DELETE set null + index; payload_locked_documents_rels.networks_id + FK cascade + index; unique indexes on name and slug. No leftover enum_shows_network. Not applied. generate:types done; importmap unchanged.

## Admin-condition choice
EWTN fields (ewtnSlug, Fill button, ewtnRecent, ewtnFetchedAt) are visible for ALL national shows (conditions use kind only; ewtnRecent/FetchedAt still need ewtnSlug). Enforcement is server-side: Fill returns 400 for non-EWTN, nightly refresh skips non-EWTN, the page/archiveLink ignore a stray ewtnSlug.

## Tests
vitest: 39 files / 249 tests pass. tsc --noEmit clean. Updated network, archiveLink, ewtnFill, ewtnSync tests (EWTN-network and no-network cases, non-EWTN refused/skipped, website fallback). E2E Ave Maria test unchanged; not run (needs migration, `npx payload run src/seed/networks.ts`, then SEED_E2E=1 shows seed).
