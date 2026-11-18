import { closestCenter, KeyboardSensor, PointerSensor, pointerWithin, type CollisionDetection } from '@dnd-kit/core'
import type { Announcements } from '@dnd-kit/core'
import type { Place } from '@/lib/site/boardOps'
import type { MenuTree } from '@/lib/site/menuTree'
import type { BoardItem } from '@/lib/site/queries'
import type { SlotData } from './Slot'

/** Pointer drags start only from non-form elements, so inputs inside headers stay usable. */
export class SafePointerSensor extends PointerSensor {
  static activators = [
    {
      eventName: 'onPointerDown' as const,
      handler: ({ nativeEvent: e }: { nativeEvent: PointerEvent }) =>
        e.isPrimary && e.button === 0 && !(e.target as Element | null)?.closest('input, textarea, select, [data-no-drag]'),
    },
  ]
}

export const collisionDetection: CollisionDetection = (args) => {
  if (args.pointerCoordinates) {
    const within = pointerWithin(args)
    if (within.length) return within
  }
  return closestCenter(args)
}

const DIRS: Record<string, [number, number]> = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

type Rect = { left: number; top: number; width: number; height: number }
type Context = { collisionRect: Rect | null; droppableRects: Map<string | number, Rect>; droppableContainers: { getEnabled(): { id: string | number; node: { current: HTMLElement | null } }[] } }

/** Arrow keys jump to the nearest drop spot in that direction. */
export function pickTarget(code: string, { collisionRect, droppableRects, droppableContainers }: Context) {
  const dir = DIRS[code]
  if (!dir || !collisionRect) return null
  const cx = collisionRect.left + collisionRect.width / 2
  const cy = collisionRect.top + collisionRect.height / 2
  let best: { rect: Rect; node: HTMLElement | null } | null = null
  let bestScore = Infinity
  for (const c of droppableContainers.getEnabled()) {
    const r = droppableRects.get(c.id)
    if (!r) continue
    // Sideways moves must clear the dragged item entirely (so a nested drop spot under the same card isn't "to the right").
    if (dir[0] === 1 && r.left < collisionRect.left + collisionRect.width - 8) continue
    if (dir[0] === -1 && r.left + r.width > collisionRect.left + 8) continue
    const along = dir[0] ? (r.left + r.width / 2 - cx) * dir[0] : (r.top + r.height / 2 - cy) * dir[1]
    if (along < 12) continue
    const across = dir[0] ? Math.max(r.top - cy, cy - (r.top + r.height), 0) : Math.max(r.left - cx, cx - (r.left + r.width), 0)
    const score = along + across * 2
    if (score < bestScore) {
      bestScore = score
      best = { rect: r, node: c.node.current }
    }
  }
  return best && {
    node: best.node,
    coordinates: { x: best.rect.left + best.rect.width / 2 - collisionRect.width / 2, y: best.rect.top + best.rect.height / 2 - collisionRect.height / 2 },
  }
}

type KeyboardInternals = {
  props: { context: { current: Context }; options: { keyboardCodes?: { end: string[]; cancel: string[] } } }
  referenceCoordinates?: { x: number; y: number }
  handleMove(event: Event, coordinates: { x: number; y: number }): void
  handleEnd(event: Event): void
  handleCancel(event: Event): void
}

/**
 * dnd-kit's stock keyboard sensor clamps moves to the page's scroll box, which stalls inside Payload's admin layout
 * (the body is the scroller). This keeps its pick-up/drop/cancel behaviour but moves straight to the chosen drop spot.
 * Written against @dnd-kit/core 6.3.1 internals (props.context, referenceCoordinates, handleMove/End/Cancel); if those
 * aren't there (a future version), it falls back to the stock sensor behaviour.
 */
// @ts-expect-error handleKeyDown is private in the base class; overriding it is the point
export class BoardKeyboardSensor extends KeyboardSensor {
  handleKeyDown(event: KeyboardEvent) {
    const self = this as unknown as KeyboardInternals
    const ok = typeof self.handleMove === 'function' && typeof self.handleEnd === 'function' && typeof self.handleCancel === 'function' && !!self.props?.context?.current
    if (!ok) return (KeyboardSensor.prototype as unknown as { handleKeyDown(e: KeyboardEvent): void }).handleKeyDown.call(this, event)
    const codes = self.props.options.keyboardCodes ?? KEYBOARD_CODES
    if (codes.end.includes(event.code)) return self.handleEnd(event)
    if (codes.cancel.includes(event.code)) return self.handleCancel(event)
    const ctx = self.props.context.current
    if (!ctx.collisionRect) return
    self.referenceCoordinates ??= { x: ctx.collisionRect.left, y: ctx.collisionRect.top }
    const target = pickTarget(event.code, ctx)
    if (!DIRS[event.code]) return
    event.preventDefault()
    if (!target) return
    self.handleMove(event, { x: target.coordinates.x - self.referenceCoordinates.x, y: target.coordinates.y - self.referenceCoordinates.y })
    target.node?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

type Ctx = { tree: MenuTree; items: Record<string, BoardItem> }

function describePlace(p: Place, { tree, items }: Ctx): string {
  if (p.area === 'tray') return 'Not on the menu'
  if (p.area === 'quick') return `Quick Links, position ${p.index + 1}`
  if (p.area === 'child') return `a child of ${items[p.parentKey]?.label ?? 'that page'}, position ${p.index + 1}`
  if (p.area === 'giveMain') return 'the Give button, as where Give goes'
  if (p.area === 'give') return `the Give button, more ways to give, position ${p.index + 1}`
  if (p.area === 'footer') return `Footer, ${tree.footer.find((f) => f.id === p.columnId)?.heading ?? 'that column'}, position ${p.index + 1}`
  const col = tree.columns.find((c) => c.id === p.columnId)
  const name = col?.label ?? 'that column'
  if (p.zone === 'page') return `${name} as its column page`
  if (p.zone === 'loose') return `${name}, position ${p.index + 1}`
  const zone = p.zone
  return `${name}, group ${col?.groups.find((g) => g.id === zone.groupId)?.title ?? ''}, position ${p.index + 1}`
}

function describeSlot(d: SlotData, ctx: Ctx): string {
  if (d.type === 'tray') return 'Not on the menu'
  if (d.type === 'card') return describePlace(d.place, ctx)
  if (d.type === 'column') return `column position ${d.index + 1}`
  return `${ctx.tree.columns.find((c) => c.id === d.columnId)?.label ?? 'the column'}, group position ${d.index + 1}`
}

const nameOf = (data: Record<string, unknown> | undefined, ctx: Ctx) =>
  data?.type === 'card' ? (ctx.items[data.key as string]?.label ?? 'card') : String(data?.label ?? 'item')

export function makeAnnouncements(ctx: Ctx): Announcements {
  return {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.data.current, ctx)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${nameOf(active.data.current, ctx)} is over ${describeSlot(over.data.current as SlotData, ctx)}.` : `${nameOf(active.data.current, ctx)} is not over a drop spot.`,
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${nameOf(active.data.current, ctx)}. Moved into ${describeSlot(over.data.current as SlotData, ctx)}.` : `Dropped ${nameOf(active.data.current, ctx)} outside a drop spot. Nothing changed.`,
    onDragCancel: ({ active }) => `Cancelled. ${nameOf(active.data.current, ctx)} was not moved.`,
  }
}

export const SCREEN_READER_INSTRUCTIONS = {
  draggable: 'To pick up this item, press Space. Use the arrow keys to move between drop spots, Space to drop it, or Escape to cancel.',
}

/** Space picks up / drops (Enter stays free to open a card). */
export const KEYBOARD_CODES = { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] }
