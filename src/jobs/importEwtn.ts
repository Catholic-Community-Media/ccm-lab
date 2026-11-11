import type { TaskConfig } from 'payload'
import { runEwtnImport } from '@/lib/schedule/runEwtnImport'

export const importEwtnTask: TaskConfig<'importEwtn'> = {
  slug: 'importEwtn',
  handler: async ({ req }) => {
    await runEwtnImport(req.payload)
    return { output: {} }
  },
}
