import type { TaskConfig } from 'payload'
import { purgeIntentions, retryIntentionEmails, runDailyList } from '@/lib/prayer/send'

/** Every lab cron run: retry failed intention emails, send the daily list when due, delete intentions older than 90 days. */
export const prayerTask: TaskConfig<'prayer'> = {
  slug: 'prayer',
  handler: async ({ req }) => {
    const { retried } = await retryIntentionEmails(req.payload)
    const daily = await runDailyList(req.payload)
    const { deleted } = await purgeIntentions(req.payload)
    return { output: { retried, dailySent: daily?.sent ?? 0, deleted } }
  },
  outputSchema: [{ name: 'retried', type: 'number' }, { name: 'dailySent', type: 'number' }, { name: 'deleted', type: 'number' }],
}
