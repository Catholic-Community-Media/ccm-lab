import type { TaskConfig } from 'payload'
import { purgeEventFiles, revertAnnual } from '@/lib/events/maintenance'
import { retryEventEmails } from '@/lib/events/send'

/** Every lab cron run: retry failed submission emails, revert ended annual events, delete old submitted files. Each stage is isolated. */
export const eventsTask: TaskConfig<'events'> = {
  slug: 'events',
  handler: async ({ req }) => {
    const { payload } = req
    let errors = 0
    const stage = async <T>(name: string, fn: () => Promise<T>): Promise<T | null> => {
      try { return await fn() } catch (e) { errors++; payload.logger.error({ err: String((e as Error)?.message ?? e) }, `events ${name} failed`); return null }
    }
    const retry = await stage('retry', () => retryEventEmails(payload))
    const annual = await stage('annual', () => revertAnnual(payload))
    const files = await stage('files', () => purgeEventFiles(payload))
    return { output: { retried: retry?.retried ?? 0, reverted: annual?.reverted ?? 0, deleted: files?.deleted ?? 0, errors } }
  },
  outputSchema: [{ name: 'retried', type: 'number' }, { name: 'reverted', type: 'number' }, { name: 'deleted', type: 'number' }, { name: 'errors', type: 'number' }],
}
