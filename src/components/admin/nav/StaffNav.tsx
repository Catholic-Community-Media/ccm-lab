import { DefaultNav } from '@payloadcms/next/rsc'
import type { ComponentProps } from 'react'

/**
 * admin.components.Nav: Payload's own nav (wrapper, hamburger, settings, logout) with its collection/global groups left
 * out — StaffNavLinks (beforeNavLinks) draws every link from buildStaffNav. Not admin.hidden: that would also remove the
 * routes (the board's "Edit full settings" opens the Pages form for editors).
 */
export function StaffNav(props: ComponentProps<typeof DefaultNav>) {
  return <DefaultNav {...props} visibleEntities={{ collections: [], globals: [] }} />
}
