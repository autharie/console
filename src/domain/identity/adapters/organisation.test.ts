import { describe, expect, it } from 'vitest'

import {
  parseOrganisationDetail,
  parseOrganisationPage,
  parseOrganisationRef,
  MALFORMED,
} from './iam-result'

const summary = {
  id: 'o1',
  name: 'Clinique Sud',
  alias: 'clinique-sud',
  description: '',
  domain: 'clinique-sud.fr',
  enabled: true,
  redirect_url: '',
  created_at: '2026-12-08T10:00:00Z',
}

describe('the organisation parsers', () => {
  it('reads a page of organisations and its next page', () => {
    expect(parseOrganisationPage({ items: [summary], next_page: 2 })).toEqual({
      items: [
        {
          id: 'o1',
          name: 'Clinique Sud',
          alias: 'clinique-sud',
          description: '',
          domain: 'clinique-sud.fr',
          enabled: true,
          redirectUrl: '',
          createdAt: '2026-12-08T10:00:00Z',
        },
      ],
      nextPage: 2,
    })
  })

  it('reads a last page', () => {
    expect(parseOrganisationPage({ items: [] }).nextPage).toBeNull()
  })

  it('reads the detail with its update date', () => {
    const detail = parseOrganisationDetail({ ...summary, updated_at: '2026-12-09T10:00:00Z' })
    expect(detail.updatedAt).toBe('2026-12-09T10:00:00Z')
    expect(detail.alias).toBe('clinique-sud')
    expect(parseOrganisationDetail(summary).updatedAt).toBeNull()
  })

  it('reads the reference of a written organisation', () => {
    expect(parseOrganisationRef({ id: 'o1' })).toEqual({ id: 'o1' })
  })

  it('refuses an answer it does not understand', () => {
    expect(() => parseOrganisationPage({ items: 'x' })).toThrow(MALFORMED)
    expect(() => parseOrganisationPage({ items: [{ ...summary, enabled: 'yes' }] })).toThrow(
      MALFORMED
    )
    expect(() => parseOrganisationDetail({ ...summary, alias: 3 })).toThrow(MALFORMED)
    expect(() => parseOrganisationRef({})).toThrow(MALFORMED)
  })
})
