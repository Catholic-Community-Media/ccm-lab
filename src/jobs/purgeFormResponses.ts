import type { TaskConfig } from 'payload'
import { purgeFormResponses } from '@/lib/forms/retention'

export const purgeFormResponsesTask: TaskConfig<'purgeFormResponses'> = {
  slug: 'purgeFormResponses',
  handler: async ({ req }) => {
    const { deleted } = await purgeFormResponses(req.payload)
    return { output: { deleted } }
  },
  outputSchema: [{ name: 'deleted', type: 'number' }],
}
