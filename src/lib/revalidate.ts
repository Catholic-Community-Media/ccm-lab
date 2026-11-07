import { revalidatePath, revalidateTag } from 'next/cache'

/** revalidatePath throws outside a Next.js request (e.g. `payload run` scripts); never let that break a save. */
export function safeRevalidate(path = '/'): void {
  try {
    revalidatePath(path, 'layout')
  } catch (err) {
    console.warn('[revalidate] skipped:', (err as Error).message)
  }
}

/**
 * Like safeRevalidate, for cache tags. Never throws (e.g. under `payload run`).
 * `expire: 0` so the next request after an admin edit gets fresh data (not stale-while-revalidate).
 */
export function safeRevalidateTag(tag: string): void {
  try {
    revalidateTag(tag, { expire: 0 })
  } catch (err) {
    console.warn('[revalidateTag] skipped:', (err as Error).message)
  }
}
