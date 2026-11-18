'use client'
import { createContext, useContext } from 'react'
import type { BoardItem } from '@/lib/site/queries'

export type DragKind = 'card' | 'column' | 'group' | 'new-page' | 'new-secure' | 'new-link' | 'new-group' | 'new-column'

export type BoardCtx = {
  items: Record<string, BoardItem>
  dragKind: DragKind | null
  dragKey: string | null
  dragColumnId: string | null
  overId: string | null
  autoRename: string | null
  clearAutoRename: () => void
  recentDrag: () => boolean
  openCard: (key: string) => void
  renameColumn: (id: string, label: string) => void
  setOverview: (id: string, text: string) => void
  setGive: (id: string, on: boolean) => void
  removeColumn: (id: string) => void
  renameGroup: (columnId: string, groupId: string, title: string) => void
  removeGroup: (columnId: string, groupId: string) => void
  addGroupTo: (columnId: string) => void
  addFooterColumn: () => void
  renameFooterColumn: (id: string, heading: string) => void
  removeFooterColumn: (id: string) => void
  moveFooterColumn: (id: string, delta: -1 | 1) => void
}

export const BoardContext = createContext<BoardCtx | null>(null)
export function useBoard(): BoardCtx {
  const c = useContext(BoardContext)
  if (!c) throw new Error('BoardContext missing')
  return c
}
