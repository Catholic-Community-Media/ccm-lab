import type { TaskConfig } from 'payload'
import { fetchAllShows } from '@/lib/episodes/ingest'
import { EPISODES_TAG, SHOWS_TAG } from '@/lib/episodes/types'
import { safeRevalidateTag } from '@/lib/revalidate'

export const fetchEpisodesTask: TaskConfig<'fetchEpisodes'> = {
  slug: 'fetchEpisodes',
  handler: async ({ req }) => {
    const results = await fetchAllShows(req.payload, {
      fetch,
      youtubeKey: process.env.YOUTUBE_API_KEY || undefined,
      log: (m) => req.payload.logger.warn(m),
    })
    req.payload.logger.info({ results }, 'fetchEpisodes done')
    safeRevalidateTag(EPISODES_TAG)
    safeRevalidateTag(SHOWS_TAG)
    return { output: {} }
  },
}
