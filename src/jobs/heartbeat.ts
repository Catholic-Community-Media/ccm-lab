import type { TaskConfig } from 'payload'
import { safeRevalidate, safeRevalidateTag } from '@/lib/revalidate'
import { LITURGY_TAG } from '@/lib/liturgy/types'

export const heartbeatTask: TaskConfig<'heartbeat'> = {
  slug: 'heartbeat',
  handler: async ({ req }) => {
    await req.payload.updateGlobal({
      slug: 'labStatus',
      data: { lastHeartbeat: new Date().toISOString() },
      req,
    })
    safeRevalidate('/')
    safeRevalidate('/today')
    safeRevalidateTag(LITURGY_TAG)
    return { output: {} }
  },
}
