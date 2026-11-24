import { BoldFeature, FixedToolbarFeature, ItalicFeature, LinkFeature, ParagraphFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

/** Short site text (footer statements, announcement): bold, italic, links and line breaks (Shift+Enter) only. */
export const simpleTextEditor = lexicalEditor({ features: [ParagraphFeature(), BoldFeature(), ItalicFeature(), LinkFeature({ enabledCollections: ['pages', 'systemPages'] }), FixedToolbarFeature()] })
