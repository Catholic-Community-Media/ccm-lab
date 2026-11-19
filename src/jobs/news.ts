import type { TaskConfig } from 'payload'
import { runNews } from '@/lib/news/ingest'

/** Every lab cron run: fetch each enabled feed (isolated), add new wire items, drop items older than 60 days. */
export const newsTask: TaskConfig<'news'> = {
  slug: 'news',
  handler: async ({ req }) => ({ output: await runNews(req.payload) }),
  outputSchema: [{ name: 'feeds', type: 'number' }, { name: 'added', type: 'number' }, { name: 'failed', type: 'number' }, { name: 'deleted', type: 'number' }],
}
