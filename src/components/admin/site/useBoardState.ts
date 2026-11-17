'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { collectRefs, refKey, removeRef, type MenuTree } from '@/lib/site/menuTree'
import type { BoardData, BoardItem } from '@/lib/site/queries'
import { createSaveQueue } from '@/lib/site/saveQueue'
import { STALE_MESSAGE } from '@/lib/site/staleSave'
import { ApiError, putTree } from './boardApi'

export type Toast = { id: number; kind: 'info' | 'error'; text: string }
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
const MAX_HISTORY = 20

function boot(data: BoardData) {
  const items: Record<string, BoardItem> = {}
  for (const i of [...data.pages, ...data.links, ...data.systemPages]) items[i.key] = i
  // Drop cards whose item no longer exists; the cleaned tree is saved with the next change.
  let tree = data.tree
  for (const r of collectRefs(data.tree)) if (!items[refKey(r)]) tree = removeRef(tree, refKey(r))
  return { items, tree }
}

export function useBoardState(data: BoardData) {
  const [start] = useState(() => boot(data))
  const [tree, setTree] = useState<MenuTree>(start.tree)
  const [items, setItems] = useState(start.items)
  const [undoCount, setUndoCount] = useState(0)
  const history = useRef<MenuTree[]>([])
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [toasts, setToasts] = useState<Toast[]>([])
  const treeRef = useRef(start.tree)
  const savedRef = useRef(start.tree)
  const dirty = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const toastId = useRef(0)
  const versionRef = useRef(data.version)
  const staleRef = useRef(false)
  const [stale, setStale] = useState(false)

  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = ++toastId.current
    setToasts((t) => [...t, { id, kind, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 9000 : 6000)
  }, [])

  const queueRef = useRef<ReturnType<typeof createSaveQueue<MenuTree>> | null>(null)
  const makeQueue = useCallback(() =>
    createSaveQueue<MenuTree>({
      getCurrent: () => treeRef.current,
      put: async (t) => {
        const r = await putTree(t, versionRef.current)
        versionRef.current = r.version
      },
      onSaved: (t) => {
        savedRef.current = t
        if (treeRef.current === t) {
          dirty.current = false
          setStatus('saved')
        }
      },
      onFail: (err) => {
        treeRef.current = savedRef.current
        dirty.current = false
        setTree(savedRef.current)
        history.current = []
        setUndoCount(0)
        setStatus('error')
        if (err instanceof ApiError && err.status === 409) {
          staleRef.current = true
          setStale(true)
          toast('error', STALE_MESSAGE)
        } else {
          toast('error', `Couldn’t save the menu: ${err instanceof Error ? err.message : 'unknown error'}`)
        }
      },
    }), [toast])
  const flush = useCallback(() => {
    queueRef.current ??= makeQueue()
    void queueRef.current.flush()
  }, [makeQueue])

  const schedule = useCallback(() => {
    dirty.current = true
    setStatus('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 300)
  }, [flush])

  /** A structural change: optimistic update, undo entry, debounced save. */
  const commit = useCallback((next: MenuTree) => {
    if (staleRef.current) return
    if (JSON.stringify(next) === JSON.stringify(treeRef.current)) return
    history.current = [...history.current.slice(-(MAX_HISTORY - 1)), treeRef.current]
    setUndoCount(history.current.length)
    treeRef.current = next
    setTree(next)
    schedule()
  }, [schedule])

  const undo = useCallback(() => {
    if (staleRef.current) return
    const prev = history.current[history.current.length - 1]
    if (!prev) return
    history.current = history.current.slice(0, -1)
    setUndoCount(history.current.length)
    treeRef.current = prev
    setTree(prev)
    schedule()
  }, [schedule])

  // Don't lose a pending save when the tab closes.
  useEffect(() => {
    const onHide = () => {
      if (dirty.current) {
        clearTimeout(timer.current)
        void putTree(treeRef.current, versionRef.current, true).catch(() => {})
      }
    }
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [])

  const putItem = useCallback((item: BoardItem) => setItems((m) => ({ ...m, [item.key]: item })), [])
  const dropItem = useCallback((key: string) => setItems((m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== key))), [])

  return { tree, treeRef, items, undoCount, status, toasts, toast, stale, commit, undo, putItem, dropItem }
}
