import type { ReactNode } from 'react'
import type { ComponentConfig, Config } from '@puckeditor/core'
import { COLUMN_BLOCKS } from '@/lib/blocks/schema'
import { ButtonsBlock } from './Buttons'
import { CardsBlock } from './Cards'
import { ColumnsBlock } from './Columns'
import { ColumnsEditorNotes } from './ColumnsEditorNotes'
import { DocumentsBlock } from './Documents'
import { DonateBlock } from './Donate'
import { EmbedBlock } from './Embed'
import { GoogleMapBlock } from './GoogleMap'
import { HeadlineBlock } from './Headline'
import { ImageBlock } from './Image'
import { LatestVideosBlock } from './LatestVideos'
import { LatestVideosPreview } from './LatestVideosPreview'
import { LinksBlock } from './Links'
import { PeopleBlock } from './People'
import { PeoplePreview } from './PeoplePreview'
import { SideNavBlock } from './SideNav'
import { TextBlock } from './Text'
import { TextImageBlock } from './TextImage'
import { VideoBlock } from './VideoEmbed'
import { VideoPreview } from './VideoPreview'
import { widthField } from './Block'
import { RichTextInlineToolbar, RichTextToolbar } from './RichTextToolbar'
import { RICH_EXTENSIONS, richSelector } from './richExtensions'
import { textFieldWithHelp } from './FieldShell'
import { FormBlock } from './Form'
import { PrayerBlock } from './Prayer'
import { UpcomingEventsBlock } from './UpcomingEvents'
import { LatestNewsBlock } from './LatestNews'
import { TodayInTheChurchBlock } from './TodayInTheChurch'
import { formPickField, mediaField, staffSectionField } from './fields'

export type BlocksRole = 'admin' | 'editor' | 'public'

/** resolveFields for modules allowed in a column: inside a Columns slot the Size field is left out. */
const hideSizeInColumn: NonNullable<ComponentConfig['resolveFields']> = (_data, { fields, parent }) => {
  if (parent?.type !== 'Columns') return fields
  const rest = { ...fields }
  delete rest.width
  return rest
}

// contentEditable: staff type straight into the preview (Puck's inline editor). The value lands in the prop and is sanitized on save.
// Toolbar: Puck's default has no strike/link/quote/rule/numbered list in one row, so renderMenu builds it from Puck's own controls (Safari-safe, see RichTextToolbar).
// Only what sanitizeRichHtml keeps: h2–h4 (the page name is the h1), left/center/right alignment, no code.
const richTextField = {
  type: 'richtext' as const, label: 'Text', contentEditable: true,
  options: { heading: { levels: [2, 3, 4] as (2 | 3 | 4)[] }, code: false as const, codeBlock: false as const, textAlign: { types: ['heading', 'paragraph', 'blockquote'], alignments: ['left', 'center', 'right'] as ('left' | 'center' | 'right')[] } },
  // Brand colour/highlight marks, paste cleanup and Cmd/Ctrl+K. Also used by the public render (Puck re-parses rich text through them).
  tiptap: { extensions: RICH_EXTENSIONS, selector: richSelector },
  renderMenu: RichTextToolbar,
  renderInlineMenu: RichTextInlineToolbar,
}

/** One Puck config for the editor (admin/editor) and the public renderer; admin-only modules are left out for editors. */
export function buildBlocksConfig({ role, zone = 'page' }: { role: BlocksRole; zone?: 'page' | 'show' }): Config {
  const components: Config['components'] = {
    Text: {
      label: 'Text',
      fields: {
        text: richTextField,
        width: widthField,
      },
      defaultProps: { text: '<p>Write something…</p>', width: 'normal' },
      render: ({ text, width }) => <TextBlock text={text} width={width} />,
    },
    TextImage: {
      label: 'Text + image',
      fields: {
        text: richTextField,
        image: mediaField('image', 'Image'),
        caption: { type: 'text', label: 'Caption', contentEditable: true, placeholder: 'Caption' },
        side: { type: 'radio', label: 'Image position', options: [{ label: 'Image on the left', value: 'left' }, { label: 'Image on the right', value: 'right' }] },
        imageSize: { type: 'radio', label: 'Image size', options: [{ label: 'Small', value: 'small' }, { label: 'Medium', value: 'medium' }] },
        width: widthField,
      },
      defaultProps: { text: '<p>Write something…</p>', image: null, caption: '', side: 'right', imageSize: 'small', width: 'normal' },
      render: ({ text, image, caption, side, imageSize, width, puck }) => <TextImageBlock text={text} image={image} caption={caption} side={side} imageSize={imageSize} width={width} editing={puck?.isEditing} />,
    },
    Columns: {
      label: 'Columns',
      // Fixed presets only. Slots take only COLUMN_BLOCKS (so no Columns in Columns, and nothing that needs page data or is
      // admin-only); validateLayout enforces the same list and the per-column / per-page caps on every save.
      fields: {
        layout: { type: 'radio', label: 'Layout', options: [
          { label: 'Two equal', value: 'equal' }, { label: 'Wide + narrow', value: 'wide-left' },
          { label: 'Narrow + wide', value: 'wide-right' }, { label: 'Three equal', value: 'three' },
        ] },
        col1: { type: 'slot', label: 'Column 1', allow: [...COLUMN_BLOCKS] },
        col2: { type: 'slot', label: 'Column 2', allow: [...COLUMN_BLOCKS] },
        col3: { type: 'slot', label: 'Column 3', allow: [...COLUMN_BLOCKS] },
        width: widthField,
      },
      defaultProps: { layout: 'equal', col1: [], col2: [], col3: [], width: 'wide' },
      render: ({ id, layout, col1, col2, col3, width, puck }) => (
        <ColumnsBlock layout={layout} col1={col1} col2={col2} col3={col3} width={width} notes={puck?.isEditing ? <ColumnsEditorNotes id={id} /> : null} />
      ),
    },
    Headline: {
      label: 'Headline',
      // A banner at full width: no Size field. Not allowed in a column (not in COLUMN_BLOCKS).
      fields: {
        image: mediaField('image', 'Banner image'),
        title: { type: 'text', label: 'Title', contentEditable: true, placeholder: 'Title' },
        subtitle: { type: 'textarea', label: 'Short line under the title' },
        buttonLabel: { type: 'text', label: 'Button text' },
        buttonHref: textFieldWithHelp('Button goes to', 'A page on this site (/about) or a website (https://…)'),
        height: { type: 'radio', label: 'Height', options: [{ label: 'Short', value: 'short' }, { label: 'Tall', value: 'tall' }] },
        align: { type: 'radio', label: 'Text position', options: [{ label: 'Left', value: 'left' }, { label: 'Centre', value: 'center' }] },
      },
      defaultProps: { image: null, title: 'Welcome', subtitle: '', buttonLabel: '', buttonHref: '', height: 'short', align: 'left' },
      render: ({ image, title, subtitle, buttonLabel, buttonHref, height, align, puck }) => <HeadlineBlock image={image} title={title} subtitle={subtitle} buttonLabel={buttonLabel} buttonHref={buttonHref} height={height} align={align} editing={puck?.isEditing} />,
    },
    Cards: {
      label: 'Cards',
      // Two to four cards in a row, always Wide: no Size field. Not allowed in a column.
      fields: {
        items: {
          type: 'array', label: 'Cards', min: 2, max: 4,
          arrayFields: {
            image: mediaField('image', 'Picture'),
            title: { type: 'text', label: 'Title' },
            text: { type: 'textarea', label: 'Short text' },
            href: textFieldWithHelp('Goes to', 'A page on this site (/about) or a website (https://…). Leave empty for a card that isn’t clickable.'),
            linkLabel: { type: 'text', label: 'Link words' },
          },
          defaultItemProps: { image: null, title: 'Card title', text: '', href: '', linkLabel: 'Learn more' },
          getItemSummary: (i: { title?: string }) => i.title || 'Card',
        },
        style: { type: 'radio', label: 'Style', options: [{ label: 'With images', value: 'images' }, { label: 'Text only', value: 'text' }] },
      },
      defaultProps: {
        items: [{ image: null, title: 'First card', text: 'A short description.', href: '', linkLabel: 'Learn more' }, { image: null, title: 'Second card', text: 'A short description.', href: '', linkLabel: 'Learn more' }],
        style: 'images',
      },
      render: ({ items, style, puck }) => <CardsBlock items={items} style={style} editing={puck?.isEditing} />,
    },
    Image: {
      label: 'Image',
      fields: { image: mediaField('image', 'Image'), caption: { type: 'text', label: 'Caption', contentEditable: true, placeholder: 'Caption' }, width: widthField },
      defaultProps: { image: null, caption: '', width: 'normal' },
      render: ({ image, caption, width, puck }) => <ImageBlock image={image} caption={caption} width={width} editing={puck?.isEditing} />,
    },
    Buttons: {
      label: 'Buttons',
      fields: {
        items: {
          type: 'array', label: 'Buttons', max: 4,
          arrayFields: {
            label: { type: 'text', label: 'Label' },
            href: textFieldWithHelp('Goes to', 'A page on this site (/about) or a website (https://…)'),
            style: { type: 'radio', label: 'Style', options: [{ label: 'Primary', value: 'primary' }, { label: 'Secondary', value: 'secondary' }] },
          },
          defaultItemProps: { label: 'Learn more', href: '/', style: 'primary' },
          getItemSummary: (i: { label?: string }) => i.label || 'Button',
        },
        width: widthField,
      },
      defaultProps: { items: [{ label: 'Learn more', href: '/', style: 'primary' }], width: 'normal' },
      render: ({ items, width, puck }) => <ButtonsBlock items={items} width={width} editing={puck?.isEditing} />,
    },
    Links: {
      label: 'Links',
      fields: {
        title: { type: 'text', label: 'Heading' },
        items: {
          type: 'array', label: 'Links',
          arrayFields: { label: { type: 'text', label: 'Label' }, href: textFieldWithHelp('Goes to', 'A page on this site (/about) or a website (https://…)'), description: { type: 'textarea', label: 'Description' } },
          getItemSummary: (i: { label?: string }) => i.label || 'Link',
        },
        width: widthField,
      },
      defaultProps: { title: '', items: [], width: 'normal' },
      render: ({ title, items, width, puck }) => <LinksBlock title={title} items={items} width={width} editing={puck?.isEditing} />,
    },
    Documents: {
      label: 'Documents (PDFs)',
      fields: {
        title: { type: 'text', label: 'Heading' },
        items: { type: 'array', label: 'Documents', arrayFields: { file: mediaField('pdf', 'PDF'), label: { type: 'text', label: 'Label (defaults to file name)' } }, getItemSummary: (i: { label?: string }) => i.label || 'Document' },
        width: widthField,
      },
      defaultProps: { title: '', items: [], width: 'normal' },
      render: ({ title, items, width, puck }) => <DocumentsBlock title={title} items={items} width={width} editing={puck?.isEditing} />,
    },
    People: {
      label: 'People (staff)',
      fields: { section: staffSectionField, title: { type: 'text', label: 'Heading' }, showHeadings: { type: 'radio', label: 'Section headings', options: [{ label: 'Show', value: true }, { label: 'Hide', value: false }] }, width: widthField },
      defaultProps: { section: null, title: '', showHeadings: true, width: 'normal' },
      // In the editor the live staff are fetched by the preview itself (nothing is stored in the layout); the public page gets them through hydrateLayout.
      render: ({ sections, section, title, showHeadings, width, puck }) =>
        puck?.isEditing ? <PeoplePreview section={section} title={title} showHeadings={showHeadings} width={width} /> : <PeopleBlock sections={sections} title={title} showHeadings={showHeadings} width={width} />,
    },
    Form: {
      label: 'Form',
      fields: { form: formPickField, heading: { type: 'text', label: 'Heading (optional)' }, width: widthField },
      defaultProps: { form: null, heading: '', width: 'normal' },
      // The editor shows a placeholder naming the form; the public page gets the form through hydrateLayout.
      render: ({ form, def, heading, width, puck }) => <FormBlock pick={form} def={def} heading={heading} width={width} editing={puck?.isEditing} />,
    },
    PrayerIntentions: {
      label: 'Prayer intentions',
      fields: { heading: { type: 'text', label: 'Heading (optional)' }, width: widthField },
      defaultProps: { heading: '', width: 'normal' },
      render: ({ heading, width, puck }) => <PrayerBlock heading={heading} width={width} editing={puck?.isEditing} />,
    },
    UpcomingEvents: {
      label: 'Upcoming events',
      fields: {
        title: { type: 'text', label: 'Heading' },
        count: { type: 'number', label: 'How many', min: 1, max: 12 },
        kind: { type: 'radio', label: 'Which events', options: [{ label: 'All', value: 'all' }, { label: 'CCM events', value: 'ccm' }, { label: 'Community', value: 'community' }] },
      },
      defaultProps: { title: 'Upcoming events', count: 3, kind: 'all' },
      render: ({ title, items, puck }) => <UpcomingEventsBlock title={title} items={items} editing={puck?.isEditing} />,
    },
    LatestNews: {
      label: 'Latest news',
      fields: {
        title: { type: 'text', label: 'Heading' },
        count: { type: 'number', label: 'How many', min: 1, max: 12 },
        sections: { type: 'text', label: 'Only these sections (optional)', placeholder: 'e.g. gulf-coast, baton-rouge' },
      },
      defaultProps: { title: 'Latest news', count: 4, sections: '' },
      render: ({ title, items, puck }) => <LatestNewsBlock title={title} items={items} editing={puck?.isEditing} />,
    },
    TodayInTheChurch: {
      label: 'Today in the Church',
      fields: { heading: { type: 'text', label: 'Heading (optional)' } },
      defaultProps: { heading: '' },
      render: ({ heading, today, puck }) => <TodayInTheChurchBlock heading={heading} today={today} editing={puck?.isEditing} />,
    },
    SideNav: {
      label: 'Side menu',
      fields: { width: widthField },
      defaultProps: { width: 'normal' },
      render: ({ nav, width, puck }) => <SideNavBlock nav={nav} width={width} editing={puck?.isEditing} />,
    },
    YouTube: {
      label: 'YouTube video or playlist',
      fields: { url: { type: 'text', label: 'YouTube link (a video or a playlist)' }, title: { type: 'text', label: 'Title (for screen readers)' }, width: widthField },
      defaultProps: { url: '', title: '', width: 'normal' },
      render: ({ url, title, width, poster, puck }) => puck?.isEditing ? <VideoPreview provider="youtube" url={url} title={title} width={width} /> : <VideoBlock provider="youtube" url={url} title={title} width={width} poster={poster} />,
    },
    Vimeo: {
      label: 'Vimeo video',
      fields: { url: { type: 'text', label: 'Vimeo link' }, title: { type: 'text', label: 'Title (for screen readers)' }, width: widthField },
      defaultProps: { url: '', title: '', width: 'normal' },
      render: ({ url, title, width, poster, puck }) => puck?.isEditing ? <VideoPreview provider="vimeo" url={url} title={title} width={width} /> : <VideoBlock provider="vimeo" url={url} title={title} width={width} poster={poster} />,
    },
    LatestVideos: {
      label: 'Latest videos',
      fields: {
        url: { type: 'text', label: 'YouTube playlist link' },
        title: { type: 'text', label: 'Heading' },
        count: { type: 'radio', label: 'How many', options: [{ label: '3', value: 3 }, { label: '4', value: 4 }, { label: '6', value: 6 }] },
        width: widthField,
      },
      defaultProps: { url: '', title: 'Latest videos', count: 3, width: 'wide' },
      // Editor: the preview fetches the videos itself (nothing is stored in the layout); the public page gets them through hydrateLayout.
      render: ({ url, title, count, videos, width, puck }) =>
        puck?.isEditing ? <LatestVideosPreview url={url} count={count} title={title} width={width} /> : <LatestVideosBlock url={url} count={count} title={title} videos={videos} width={width} />,
    },
    // Key stays "Donate" (saved pages refer to it); staff see "Zeffy form".
    Donate: {
      label: 'Zeffy form',
      fields: {
        formUrl: { type: 'textarea', label: 'Zeffy form (link or embed code)' },
        mode: { type: 'radio', label: 'Show as', options: [{ label: 'On the page', value: 'embed' }, { label: 'A button (opens the form)', value: 'button' }] },
        label: { type: 'text', label: 'Button text (for a button)' },
        width: widthField,
      },
      defaultProps: { formUrl: '', mode: 'embed', label: 'Give now', width: 'normal' },
      render: ({ formUrl, mode, label, width, puck }) => <DonateBlock formUrl={formUrl} mode={mode} label={label} width={width} editing={puck?.isEditing} />,
    },
    GoogleMap: {
      label: 'Map',
      fields: { place: { type: 'text', label: 'Address (or a Google Maps embed link)' }, title: { type: 'text', label: 'Title' }, height: { type: 'number', label: 'Height (px)', min: 200, max: 800 }, width: widthField },
      defaultProps: { place: '', title: '', height: 360, width: 'normal' },
      render: ({ place, title, height, width, puck }) => <GoogleMapBlock place={place} title={title} height={height} width={width} editing={puck?.isEditing} />,
    },
  }
  if (role === 'editor') {
    // Read-only, so an Embed an admin added still shows (and survives) when an editor opens the page; not in any category, so it can't be inserted.
    components.Embed = {
      label: 'Embed (admins)',
      fields: {},
      permissions: { edit: false, delete: false, duplicate: false, insert: false },
      render: ({ url, html, title, height, width }) => <EmbedBlock url={url} html={html} title={title} height={height} width={width} />,
    }
  } else {
    components.Embed = {
      label: 'Embed (admins)',
      fields: { url: { type: 'text', label: 'https:// address to frame' }, html: { type: 'textarea', label: 'Or HTML (runs in a sandboxed frame)' }, title: { type: 'text', label: 'Title' }, height: { type: 'number', label: 'Height (px)', min: 100, max: 2000 }, width: widthField },
      defaultProps: { url: '', html: '', title: '', height: 400, width: 'normal' },
      render: ({ url, html, title, height, width }) => <EmbedBlock url={url} html={html} title={title} height={height} width={width} />,
    }
  }
  // A module inside a column always fills it: no Size option there (and the public CSS ignores a stored width).
  for (const name of COLUMN_BLOCKS) {
    const c = components[name] as ComponentConfig | undefined
    if (c?.fields?.width) c.resolveFields = hideSizeInColumn
  }
  // Show extras have no page context (no menu position), so People, Side menu and the page-only modules aren't offered there.
  // Show pages still get Today in the Church (it needs no page context).
  const noPageContext = zone !== 'page'
  const categories = {
    sections: { title: 'Sections', components: ['Headline', 'Cards', 'TextImage', 'Columns'] },
    core: { title: 'Core', components: noPageContext ? ['Text', 'Image', 'Buttons', 'Links', 'Documents'] : ['Text', 'Image', 'Buttons', 'Links', 'Documents', 'People', 'SideNav', 'Form'] },
    media: { title: 'Images & Video', components: ['YouTube', 'Vimeo', 'LatestVideos'] },
    social: { title: 'Social & Embed', components: role === 'editor' ? ['GoogleMap'] : ['GoogleMap', 'Embed'] },
    catholic: { title: 'Catholic', components: noPageContext ? ['Donate', 'TodayInTheChurch'] : ['Donate', 'PrayerIntentions', 'UpcomingEvents', 'TodayInTheChurch'] },
    ...(noPageContext ? {} : { news: { title: 'News', components: ['LatestNews'] } }),
  }
  if (noPageContext) { delete components.People; delete components.SideNav; delete components.Form; delete components.PrayerIntentions; delete components.UpcomingEvents; delete components.LatestNews }
  return { components, categories, root: { fields: {}, render: ({ children }: { children: ReactNode }) => <div className="blocks">{children}</div> } }
}
