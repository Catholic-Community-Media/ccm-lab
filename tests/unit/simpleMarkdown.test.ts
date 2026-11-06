import { describe, expect, it } from 'vitest'
import { parseSimpleMarkdown } from '@/lib/simpleMarkdown'

describe('parseSimpleMarkdown', () => {
  it('splits headings, ordered lists and paragraphs; keeps single line breaks', () => {
    const blocks = parseSimpleMarkdown('Intro text\n\n## Terms\n\nA para\nsecond line\n\n### Sub\n\n1. One\n2. Two\n')
    expect(blocks).toEqual([
      { type: 'p', lines: ['Intro text'] },
      { type: 'h2', text: 'Terms', id: 'terms' },
      { type: 'p', lines: ['A para', 'second line'] },
      { type: 'h3', text: 'Sub', id: 'sub' },
      { type: 'ol', items: ['One', 'Two'] },
    ])
  })
  it('slugifies heading ids', () => {
    expect(parseSimpleMarkdown('## Electronic Communications, Transactions, and Signatures')[0]).toMatchObject({
      id: 'electronic-communications-transactions-and-signatures',
    })
  })
})
