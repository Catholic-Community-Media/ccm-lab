import 'server-only'
import { readR2 } from '@/lib/r2'

/** Bytes of a submitted file (same bucket and prefix the storage plugin writes to). */
export const readEventFile = (doc: { filename: string; prefix?: string | null }): Promise<Buffer> => readR2(`${doc.prefix || 'event-files'}/${doc.filename}`)
