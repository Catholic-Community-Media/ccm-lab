// Block names shared by the editor config, the public renderer and server hooks (no React here).
export const BLOCK_TYPES = ['Text', 'TextImage', 'Image', 'Buttons', 'Links', 'Documents', 'YouTube', 'Vimeo', 'LatestVideos', 'GoogleMap', 'Embed', 'People', 'SideNav', 'Donate'] as const
export type BlockType = (typeof BLOCK_TYPES)[number]
export const ADMIN_ONLY_BLOCKS: readonly string[] = ['Embed']
/** Props holding Puck rich text (HTML), sanitized on every save. */
export const RICH_FIELDS: Record<string, string[]> = { Text: ['text'], TextImage: ['text'] }
export const WIDTHS = ['normal', 'wide', 'full'] as const
export type Width = (typeof WIDTHS)[number]
