/** Serialized saver: each flush saves whatever is current when it actually runs; a failure cancels flushes queued before it. */
export function createSaveQueue<T>(o: { getCurrent: () => T; put: (v: T) => Promise<unknown>; onSaved: (v: T) => void; onFail: (e: unknown) => void }) {
  let chain: Promise<void> = Promise.resolve()
  let generation = 0
  return {
    flush(): Promise<void> {
      const queuedIn = generation
      chain = chain.then(async () => {
        if (queuedIn !== generation) return
        const value = o.getCurrent()
        try {
          await o.put(value)
          o.onSaved(value)
        } catch (e) {
          generation++
          o.onFail(e)
        }
      })
      return chain
    },
  }
}
