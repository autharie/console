import { describe, expect, it } from 'vitest'

import { parseAuthPage, parseAuthPages, parseSavedAuthPage } from './page-document'

const page = (over: Record<string, unknown> = {}) => ({
  page_type: 'login',
  document: {
    va: 'top',
    tree: [
      {
        id: 'a',
        type: 'container',
        p: { gap: 8 },
        c: [{ id: 'b', type: 'text', content: 'Hi', p: {} }],
      },
    ],
  },
  version: 3,
  updated_at: '2026-12-08T10:00:00Z',
  ...over,
})

describe('parseAuthPage', () => {
  it('parses a stored page', () => {
    expect(parseAuthPage(page())).toEqual({
      pageType: 'login',
      document: {
        va: 'top',
        tree: [
          {
            id: 'a',
            type: 'container',
            p: { gap: 8 },
            c: [{ id: 'b', type: 'text', content: 'Hi', p: {} }],
          },
        ],
      },
      version: 3,
      updatedAt: '2026-12-08T10:00:00Z',
    })
  })

  it.each([
    ['not an object', null],
    ['an array', []],
    ['unknown page type', page({ page_type: 'nope' })],
    ['missing version', page({ version: undefined })],
    ['zero version', page({ version: 0 })],
    ['fractional version', page({ version: 1.5 })],
    ['string version', page({ version: '1' })],
    ['missing updated_at', page({ updated_at: undefined })],
    ['bad va', page({ document: { va: 'left', tree: [] } })],
    ['missing tree', page({ document: { va: 'top' } })],
    ['tree not an array', page({ document: { va: 'top', tree: {} } })],
    [
      'unknown block type',
      page({ document: { va: 'top', tree: [{ id: 'a', type: 'toString', p: {} }] } }),
    ],
    ['node without id', page({ document: { va: 'top', tree: [{ type: 'text', p: {} }] } })],
    ['node without p', page({ document: { va: 'top', tree: [{ id: 'a', type: 'text' }] } })],
    [
      'bad prop value',
      page({ document: { va: 'top', tree: [{ id: 'a', type: 'text', p: { gap: {} } }] } }),
    ],
    [
      'bad nested child',
      page({ document: { va: 'top', tree: [{ id: 'a', type: 'text', p: {}, c: [1] }] } }),
    ],
  ])('rejects %s', (_name, body) => {
    expect(() => parseAuthPage(body)).toThrow('Malformed auth page response')
  })
})

describe('parseAuthPages and parseSavedAuthPage', () => {
  it('parses the list and the saved answer', () => {
    expect(
      parseAuthPages({ data: [page(), page({ page_type: 'totp' })] }).map((p) => p.pageType)
    ).toEqual(['login', 'totp'])
    expect(parseSavedAuthPage({ data: page() }).version).toBe(3)
  })

  it('rejects malformed bodies', () => {
    expect(() => parseAuthPages(undefined)).toThrow('Malformed')
    expect(() => parseAuthPages({})).toThrow('Malformed')
    expect(() => parseAuthPages({ data: [page(), 5] })).toThrow('Malformed')
    expect(() => parseSavedAuthPage({})).toThrow('Malformed')
    expect(() => parseSavedAuthPage(undefined)).toThrow('Malformed')
  })
})
