import type { TaskConfig } from 'payload'

/** Every lab cron run: overrides from before today go back to Auto (the 11:59 PM reset). */
export const pledgeTask: TaskConfig<'pledge'> = {
  slug: 'pledge',
  handler: async ({ req }) => {
    // Lazy: queries.ts is server-only, which the Payload CLI (generate:types, migrate) can't load.
    const { resetStaleOverrides } = await import('@/lib/pledge/queries')
    return { output: await resetStaleOverrides(req.payload, Date.now()) }
  },
  outputSchema: [{ name: 'reset', type: 'number' }],
}
