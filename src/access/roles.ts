import type { Access, FieldAccess } from 'payload'

export const ROLES = ['admin', 'editor', 'events', 'contributor', 'volunteer'] as const
export type Role = (typeof ROLES)[number]

type MaybeUser = { role?: Role | string | null } | null | undefined

export function hasRole(user: MaybeUser, ...roles: Role[]): boolean {
  return !!user?.role && (roles as string[]).includes(user.role)
}

export const isAdmin: Access = ({ req }) => hasRole(req.user as MaybeUser, 'admin')
export const isEditorOrAdmin: Access = ({ req }) => hasRole(req.user as MaybeUser, 'admin', 'editor')
export const isLoggedIn: Access = ({ req }) => !!req.user
type PledgeUser = { role?: Role | string | null; pledgeAccess?: boolean | null } | null | undefined
/** Pledge drive access is a per-person toggle (Christopher, 2026-11-23): admins and editors always; anyone else when the checkbox is on. */
export const canPledge = (user: PledgeUser): boolean => hasRole(user, 'admin', 'editor') || user?.pledgeAccess === true
export const isPledgeStaff: Access = ({ req }) => canPledge(req.user as PledgeUser)
/** Running the drive (go live, extend, end, start/end the drive, drive settings) stays with admins and editors (Christopher, 2026-11-23); the checkbox alone gives Numbers, Shout-outs and Matches. */
export const canRunDrive = (user: PledgeUser): boolean => hasRole(user, 'admin', 'editor')
export const editorFieldOnly: FieldAccess = ({ req }) => hasRole(req.user as MaybeUser, 'admin', 'editor')
export const adminFieldOnly: FieldAccess = ({ req }) => hasRole(req.user as MaybeUser, 'admin')
