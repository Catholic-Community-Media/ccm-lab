import { useSyncExternalStore } from 'react'

// Preview sizes. Desktop is 1100 (the site's content column is at most 72rem, so it shows the real page); Puck can zoom a
// viewport out but never above its auto-fit, so the way to a big preview is the right default size and narrow panels.
export const VIEWPORTS = [
  { width: 390, height: 'auto' as const, label: 'Phone', icon: 'Smartphone' as const },
  { width: 768, height: 'auto' as const, label: 'Tablet', icon: 'Tablet' as const },
  { width: 1100, height: 'auto' as const, label: 'Desktop', icon: 'Monitor' as const },
]
const PLUGIN_BAR = 68 // Puck's left icon bar
const TRAY_WIDTH = 248
const FIELDS_WIDTH = 264
const COLLAPSE_TRAY_BELOW = 1200
const MIN_COMFORTABLE_ZOOM = 0.7

const PUCK_MIN_PANEL = 192 // Puck's own resize minimum
const MAX_PANEL_SHARE = 0.3

/** A saved panel width (Puck stores any width, with no upper bound) kept to 30% of the screen, never under Puck's minimum. */
export function clampPanel(saved: unknown, screenWidth: number, fallback: number): number {
  if (typeof saved !== 'number' || !Number.isFinite(saved)) return fallback
  return Math.round(Math.max(PUCK_MIN_PANEL, Math.min(saved, MAX_PANEL_SHARE * screenWidth)))
}

/** Starting layout for the editor on this screen: the tray collapses on narrow screens, panels are slimmer than Puck's (saved
 *  widths are honoured but capped), and the preview starts at the widest size that still shows at a comfortable zoom. Browser only.
 *  `saved` is the parsed puck-sidebar-widths value (anything else counts as none). */
export function initialUi(screenWidth: number, saved?: unknown) {
  const s = saved && typeof saved === 'object' ? (saved as Record<string, unknown>) : {}
  const left = clampPanel(s.left, screenWidth, TRAY_WIDTH)
  const right = clampPanel(s.right, screenWidth, FIELDS_WIDTH)
  const tray = screenWidth >= COLLAPSE_TRAY_BELOW
  const frame = screenWidth - PLUGIN_BAR - (tray ? left : 0) - right
  const fit = [...VIEWPORTS].reverse().find((v) => frame / v.width >= MIN_COMFORTABLE_ZOOM) ?? VIEWPORTS[0]
  return {
    leftSideBarVisible: tray,
    leftSideBarWidth: left,
    rightSideBarWidth: right,
    viewports: { current: { width: fit.width, height: fit.height }, controlsVisible: true, options: [] },
  }
}

let measured: ReturnType<typeof initialUi> | null = null
const never = () => () => {}
function measure() {
  if (!measured) {
    let saved: unknown
    try { saved = JSON.parse(localStorage.getItem('puck-sidebar-widths') ?? 'null') } catch { /* private mode or malformed: use the defaults */ }
    measured = initialUi(window.innerWidth, saved)
  }
  return measured
}
/** The starting `ui` for this screen; null while rendering on the server and during hydration. */
export function useInitialUi() {
  return useSyncExternalStore(never, measure, () => null)
}
