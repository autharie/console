import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  EMPTY_ANNOUNCEMENT_FORM,
  changedFields,
  isHttpsUrl,
  toForm,
  validateAnnouncement,
  type AnnouncementForm,
} from './form'

const form = (patch: Partial<AnnouncementForm>): AnnouncementForm => ({
  title: 'Agents are here',
  body: 'You can now run agents.',
  link: '',
  ...patch,
})

const stored = (patch: Partial<Schemas.AnnouncementView> = {}): Schemas.AnnouncementView => ({
  id: 'a1',
  title: 'Agents are here',
  body: 'You can now run agents.',
  link: null,
  status: 'draft',
  published_at: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...patch,
})

const ok = (patch: Partial<AnnouncementForm>) => {
  const result = validateAnnouncement(form(patch))
  if ('errors' in result) throw new Error(JSON.stringify(result.errors))
  return result.value
}

const errors = (patch: Partial<AnnouncementForm>) => {
  const result = validateAnnouncement(form(patch))
  return 'errors' in result ? result.errors : {}
}

describe('validateAnnouncement title', () => {
  it('accepts 120 characters and refuses 121', () => {
    expect(errors({ title: 'a'.repeat(120) })).toEqual({})
    expect(errors({ title: 'a'.repeat(121) }).title).toBe('Use 120 characters or fewer.')
  })

  it('refuses empty and whitespace only', () => {
    expect(errors({ title: '' }).title).toBe('A title is required.')
    expect(errors({ title: '   \n ' }).title).toBe('A title is required.')
  })

  it('counts after trim', () => {
    expect(errors({ title: `  ${'a'.repeat(120)}  ` })).toEqual({})
    expect(ok({ title: '  Hello  ' }).title).toBe('Hello')
  })

  it('counts Unicode scalar values, not UTF-16 units', () => {
    expect(errors({ title: '😀'.repeat(120) })).toEqual({})
    expect(errors({ title: '😀'.repeat(121) }).title).toBeDefined()
    expect(errors({ title: 'é'.repeat(120) })).toEqual({})
  })
})

describe('validateAnnouncement body', () => {
  it('accepts 2000 characters and refuses 2001', () => {
    expect(errors({ body: 'a'.repeat(2000) })).toEqual({})
    expect(errors({ body: 'a'.repeat(2001) }).body).toBe('Use 2000 characters or fewer.')
  })

  it('refuses empty and whitespace only', () => {
    expect(errors({ body: '' }).body).toBe('Some text is required.')
    expect(errors({ body: ' \n\t ' }).body).toBe('Some text is required.')
  })

  it('counts multi-byte characters as one each and keeps inner line breaks', () => {
    expect(errors({ body: '😀'.repeat(2000) })).toEqual({})
    expect(errors({ body: '😀'.repeat(2001) }).body).toBeDefined()
    expect(ok({ body: ' one\ntwo ' }).body).toBe('one\ntwo')
  })
})

describe('validateAnnouncement link', () => {
  it('treats an empty or blank link as absent', () => {
    expect(ok({ link: '' }).link).toBeNull()
    expect(ok({ link: '   ' }).link).toBeNull()
  })

  it('accepts an absolute https URL and trims it', () => {
    expect(ok({ link: ' https://autharie.com/docs ' }).link).toBe('https://autharie.com/docs')
  })

  it('refuses anything that is not an absolute https URL', () => {
    for (const link of [
      'http://autharie.com',
      'ftp://autharie.com',
      'javascript:alert(1)',
      'autharie.com',
      '//autharie.com',
      '/docs',
      'https://',
      'https:autharie.com',
      'https://exa mple.com',
    ]) {
      expect(errors({ link }).link, link).toBe('Use an absolute https:// link.')
    }
  })

  it('bounds the link at 500 characters', () => {
    const base = 'https://autharie.com/'
    expect(errors({ link: base + 'a'.repeat(500 - base.length) })).toEqual({})
    expect(errors({ link: base + 'a'.repeat(501 - base.length) }).link).toBe(
      'Use 500 characters or fewer.'
    )
  })

  it('reports every failing field at once and returns no value', () => {
    const result = validateAnnouncement({ title: '', body: '', link: 'nope' })
    expect(result).toEqual({
      errors: {
        title: 'A title is required.',
        body: 'Some text is required.',
        link: 'Use an absolute https:// link.',
      },
    })
  })
})

describe('isHttpsUrl', () => {
  it('is true only for https URLs with a host', () => {
    expect(isHttpsUrl('https://autharie.com')).toBe(true)
    expect(isHttpsUrl('http://autharie.com')).toBe(false)
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false)
  })
})

describe('toForm', () => {
  it('maps a stored announcement and a missing link to an empty field', () => {
    expect(toForm(stored())).toEqual({
      title: 'Agents are here',
      body: 'You can now run agents.',
      link: '',
    })
    expect(toForm(stored({ link: 'https://a.io' })).link).toBe('https://a.io')
    expect(toForm(stored({ link: undefined })).link).toBe('')
    expect(EMPTY_ANNOUNCEMENT_FORM).toEqual({ title: '', body: '', link: '' })
  })
})

describe('changedFields', () => {
  it('is empty when nothing changed, even if only whitespace differs', () => {
    expect(changedFields(stored(), ok({}))).toEqual({})
    expect(changedFields(stored(), ok({ title: '  Agents are here ' }))).toEqual({})
  })

  it('sends only the fields that changed', () => {
    expect(changedFields(stored(), ok({ title: 'New title' }))).toEqual({ title: 'New title' })
    expect(changedFields(stored(), ok({ body: 'Other' }))).toEqual({ body: 'Other' })
    expect(changedFields(stored(), ok({ link: 'https://a.io' }))).toEqual({
      link: 'https://a.io',
    })
  })

  it('sends link null when the link is cleared', () => {
    expect(changedFields(stored({ link: 'https://a.io' }), ok({ link: '' }))).toEqual({
      link: null,
    })
  })

  it('does not send the link when it is empty on both sides', () => {
    expect(changedFields(stored({ link: undefined }), ok({ link: '' }))).toEqual({})
    expect(changedFields(stored({ link: null }), ok({ link: '' }))).toEqual({})
  })

  it('sends several changes together', () => {
    expect(
      changedFields(stored({ link: 'https://a.io' }), ok({ title: 'T', body: 'B', link: '' }))
    ).toEqual({ title: 'T', body: 'B', link: null })
  })
})
