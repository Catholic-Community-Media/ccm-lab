import { describe, expect, it } from 'vitest'
import { pathConflict } from '@/lib/site/pathTaken'

const rows = [
  { collection: 'pages' as const, id: 1, url: 'italy-2023', aliases: ['italy', 'pages/1/italy'] },
  { collection: 'systemPages' as const, id: 7, url: undefined, aliases: ['listen-live'] },
]

describe('pathConflict', () => {
  it('finds the owner of a url or alias', () => {
    expect(pathConflict('italy', rows, { collection: 'pages', id: 2 })).toEqual({ collection: 'pages', id: 1, field: 'alias' })
    expect(pathConflict('italy-2023', rows, { collection: 'pages', id: 2 })).toEqual({ collection: 'pages', id: 1, field: 'url' })
    expect(pathConflict('listen-live', rows, { collection: 'pages', id: 2 })).toEqual({ collection: 'systemPages', id: 7, field: 'alias' })
  })
  it('ignores the document being edited', () => {
    expect(pathConflict('italy', rows, { collection: 'pages', id: 1 })).toBeNull()
  })
})
