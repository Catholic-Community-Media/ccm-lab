import type { TaskConfig } from 'payload'
import { purgeIntentions, retryIntentionEmails, runDailyList } from '@/lib/prayer/send'

/** Every lab cron run: retry failed intention emails, send the daily list when due, delete intentions older than 90 days. Each stage is isolated. */
export const prayerTask: TaskConfig<'prayer'> = {
  slug: 'prayer',
  handler: async ({ req }) => {
    const { payload } = req
    let errors = 0
    const stage = async <T>(name: string, fn: () => Promise<T>): Promise<T | null> => {
      try { return await fn() } catch (e) { errors++; payload.logger.error({ err: String((e as Error)?.message ?? e) }, `prayer ${name} failed`); return null }
    }
    const retry = await stage('retry', () => retryIntentionEmails(payload))
    const daily = await stage('daily list', () => runDailyList(payload))
    const purge = await stage('purge', () => purgeIntentions(payload))
    return { output: { retried: retry?.retried ?? 0, dailySent: daily?.sent ?? 0, deleted: purge?.deleted ?? 0, errors } }
  },
  outputSchema: [{ name: 'retried', type: 'number' }, { name: 'dailySent', type: 'number' }, { name: 'deleted', type: 'number' }, { name: 'errors', type: 'number' }],
}
