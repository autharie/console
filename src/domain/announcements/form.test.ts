import { describe, expect, it } from 'vitest'

import { EMPTY_ANNOUNCEMENT_FORM, validateAnnouncement, type AnnouncementForm } from './form'

const form = (overrides: Partial<AnnouncementForm> = {}): AnnouncementForm => ({
  title: 'Backups you can schedule',
  pointTitle: 'Pick a window',
  pointText: 'Daily or weekly.',
  link: '',
  ...overrides,
})

const errorsOf = (overrides: Partial<AnnouncementForm>) => {
  const result = validateAnnouncement(form(overrides))
  return 'errors' in result ? result.errors : {}
}

describe('validateAnnouncement', () => {
  it('writes a draft for everyone with one point and no button', () => {
    expect(validateAnnouncement(form({ title: '  Backups you can schedule  ' }))).toEqual({
      value: {
        title: 'Backups you can schedule',
        category: 'new',
        points: [{ icon: 'sparkles', title: 'Pick a window', text: 'Daily or weekly.' }],
        audience: { kind: 'everyone' },
      },
    })
  })

  it('turns a link into a button that opens it', () => {
    const result = validateAnnouncement(form({ link: ' https://autharie.fr/docs ' }))

    expect('value' in result && result.value.action).toEqual({
      label: 'Learn more',
      target: { kind: 'url', url: 'https://autharie.fr/docs' },
    })
  })

  it('names every field that is missing', () => {
    const result = validateAnnouncement(EMPTY_ANNOUNCEMENT_FORM)

    expect(result).toEqual({
      errors: {
        title: 'A title is required.',
        pointTitle: 'A point is required.',
        pointText: 'Some text is required.',
      },
    })
  })

  it('holds each field to the bound the API holds it to', () => {
    expect(errorsOf({ title: 'a'.repeat(121) }).title).toBe('Use 120 characters or fewer.')
    expect(errorsOf({ title: 'a'.repeat(120) }).title).toBeUndefined()
    expect(errorsOf({ pointTitle: 'a'.repeat(61) }).pointTitle).toBe('Use 60 characters or fewer.')
    expect(errorsOf({ pointText: 'a'.repeat(241) }).pointText).toBe('Use 240 characters or fewer.')
    expect(errorsOf({ pointText: 'é'.repeat(240) }).pointText).toBeUndefined()
    expect(errorsOf({ link: `https://autharie.fr/${'a'.repeat(500)}` }).link).toBe(
      'Use 500 characters or fewer.'
    )
  })

  it('refuses a link that is not an absolute https address', () => {
    for (const link of ['http://autharie.fr', 'autharie.fr', 'javascript:alert(1)']) {
      expect(errorsOf({ link }).link, link).toBe('Use an absolute https:// link.')
    }
  })
})
