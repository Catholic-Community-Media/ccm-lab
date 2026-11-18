import type { TaskConfig } from 'payload'
import { retryFormEmails } from '@/lib/forms/send'

export const formEmailRetryTask: TaskConfig<'formEmailRetry'> = {
  slug: 'formEmailRetry',
  handler: async ({ req }) => {
    const { retried } = await retryFormEmails(req.payload)
    return { output: { retried } }
  },
  outputSchema: [{ name: 'retried', type: 'number' }],
}
