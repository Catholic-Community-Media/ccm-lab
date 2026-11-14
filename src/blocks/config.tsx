import type { ReactNode } from 'react'
import type { Config } from '@puckeditor/core'
import { ButtonsBlock } from './Buttons'
import { DocumentsBlock } from './Documents'
import { ImageBlock } from './Image'
import { LinksBlock } from './Links'
import { TextBlock } from './Text'
import { widthField } from './Block'
import { mediaField } from './fields'

export type BlocksRole = 'admin' | 'editor' | 'public'

/** One Puck config for the editor (admin/editor) and the public renderer; admin-only modules are left out for editors. */
export function buildBlocksConfig({ role }: { role: BlocksRole }): Config {
  const components: Config['components'] = {
    Text: {
      label: 'Text',
      fields: { text: { type: 'richtext', label: 'Text' }, width: widthField },
      defaultProps: { text: '<p>Write something…</p>', width: 'normal' },
      render: ({ text, width }) => <TextBlock text={text} width={width} />,
    },
    Image: {
      label: 'Image',
      fields: { image: mediaField('image', 'Image'), caption: { type: 'text', label: 'Caption' }, width: widthField },
      defaultProps: { image: null, caption: '', width: 'normal' },
      render: ({ image, caption, width }) => <ImageBlock image={image} caption={caption} width={width} />,
    },
    Buttons: {
      label: 'Buttons',
      fields: {
        items: {
          type: 'array', label: 'Buttons', max: 4,
          arrayFields: {
            label: { type: 'text', label: 'Label' },
            href: { type: 'text', label: 'Link (/page, https://…, mailto:, tel:)' },
            style: { type: 'radio', label: 'Style', options: [{ label: 'Primary', value: 'primary' }, { label: 'Secondary', value: 'secondary' }] },
          },
          defaultItemProps: { label: 'Learn more', href: '/', style: 'primary' },
          getItemSummary: (i: { label?: string }) => i.label || 'Button',
        },
        width: widthField,
      },
      defaultProps: { items: [{ label: 'Learn more', href: '/', style: 'primary' }], width: 'normal' },
      render: ({ items, width }) => <ButtonsBlock items={items} width={width} />,
    },
    Links: {
      label: 'Links',
      fields: {
        title: { type: 'text', label: 'Heading' },
        items: {
          type: 'array', label: 'Links',
          arrayFields: { label: { type: 'text', label: 'Label' }, href: { type: 'text', label: 'Link' }, description: { type: 'textarea', label: 'Description' } },
          getItemSummary: (i: { label?: string }) => i.label || 'Link',
        },
        width: widthField,
      },
      defaultProps: { title: '', items: [], width: 'normal' },
      render: ({ title, items, width }) => <LinksBlock title={title} items={items} width={width} />,
    },
    Documents: {
      label: 'Documents',
      fields: {
        title: { type: 'text', label: 'Heading' },
        items: { type: 'array', label: 'Documents', arrayFields: { file: mediaField('pdf', 'PDF'), label: { type: 'text', label: 'Label (defaults to file name)' } }, getItemSummary: (i: { label?: string }) => i.label || 'Document' },
        width: widthField,
      },
      defaultProps: { title: '', items: [], width: 'normal' },
      render: ({ title, items, width }) => <DocumentsBlock title={title} items={items} width={width} />,
    },
  }
  const categories = {
    core: { title: 'Core', components: ['Text', 'Image', 'Buttons', 'Links', 'Documents'] },
    media: { title: 'Images & Video', components: [] as string[] },
    social: { title: 'Social & Embed', components: [] as string[] },
    catholic: { title: 'Catholic', components: [] as string[] },
  }
  void role // used by Task 5 (Embed is admin-only)
  return { components, categories, root: { fields: {}, render: ({ children }: { children: ReactNode }) => <div className="blocks">{children}</div> } }
}
