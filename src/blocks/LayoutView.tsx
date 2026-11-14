import { Render } from '@puckeditor/core/rsc'
import type { PageLayout } from '@/lib/blocks/layout'
import { buildBlocksConfig } from './config'
import './blocks.css'

const config = buildBlocksConfig({ role: 'public' })

export function LayoutView({ layout }: { layout: PageLayout }) {
  return <Render config={config} data={layout} />
}
