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

/** Starting layout for the editor on this screen: the tray collapses on narrow screens, panels are slimmer than Puck's, and the
 *  preview starts at the widest size that still shows at a comfortable zoom (auto-fit does the rest). Browser only. */
export function initialUi(screenWidth: number, savedWidths: boolean) {
  const tray = screenWidth >= COLLAPSE_TRAY_BELOW
  const frame = screenWidth - PLUGIN_BAR - (tray ? TRAY_WIDTH : 0) - FIELDS_WIDTH
  const fit = [...VIEWPORTS].reverse().find((v) => frame / v.width >= MIN_COMFORTABLE_ZOOM) ?? VIEWPORTS[0]
  return {
    leftSideBarVisible: tray,
    ...(savedWidths ? {} : { leftSideBarWidth: TRAY_WIDTH, rightSideBarWidth: FIELDS_WIDTH }),
    viewports: { current: { width: fit.width, height: fit.height }, controlsVisible: true, options: [] },
  }
}

let measured: ReturnType<typeof initialUi> | null = null
const never = () => () => {}
function measure() {
  if (!measured) {
    let saved = false
    try { saved = !!localStorage.getItem('puck-sidebar-widths') } catch { /* private mode: use the defaults */ }
    measured = initialUi(window.innerWidth, saved)
  }
  return measured
}
/** The starting `ui` for this screen; null while rendering on the server and during hydration. */
export function useInitialUi() {
  return useSyncExternalStore(never, measure, () => null)
}
