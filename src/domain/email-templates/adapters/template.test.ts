import { describe, expect, it } from 'vitest'

import {
  MAX_MJML_BYTES,
  MAX_TEMPLATE_NAME,
  createOperation,
  emailTypeLabel,
  emptyTemplateDraft,
  exportFileName,
  exportMime,
  exportOperation,
  hasTemplateErrors,
  isEmailType,
  listOperation,
  mjmlError,
  nameError,
  renameOperation,
  templateDraftErrors,
  updateOperation,
} from './template'
import {
  parseExport,
  parseTemplateDetail,
  parseTemplatePage,
  parseTemplateRef,
  parseVariables,
} from './template-result'

const row = {
  id: 't1',
  name: 'Welcome',
  email_type: 'magic_link',
  created_at: '2026-12-08T10:00:00Z',
  updated_at: '2026-12-09T10:00:00Z',
}

describe('the template parsers', () => {
  it('reads a page and its next page', () => {
    expect(parseTemplatePage({ items: [row], next_page: 2 })).toEqual({
      items: [
        {
          id: 't1',
          name: 'Welcome',
          emailType: 'magic_link',
          createdAt: '2026-12-08T10:00:00Z',
          updatedAt: '2026-12-09T10:00:00Z',
        },
      ],
      nextPage: 2,
    })
    expect(parseTemplatePage({ items: [] }).nextPage).toBeNull()
  })

  it('reads a template with its source', () => {
    const detail = parseTemplateDetail({ ...row, mjml: '<mjml/>', structure: { a: 1 } })
    expect(detail.mjml).toBe('<mjml/>')
    expect(detail.structure).toEqual({ a: 1 })
    expect(detail.emailType).toBe('magic_link')
  })

  it('reads variables, exports and ids', () => {
    expect(parseVariables({ variables: ['a', 'b'] })).toEqual(['a', 'b'])
    expect(parseExport({ format: 'json', content: '{}' })).toEqual({
      format: 'json',
      content: '{}',
    })
    expect(parseTemplateRef({ id: 't1' })).toEqual({ id: 't1' })
  })

  it('refuses data it does not understand', () => {
    expect(() => parseTemplatePage({ items: 'x' })).toThrow()
    expect(() => parseTemplatePage({ items: [{ ...row, email_type: 'other' }] })).toThrow()
    expect(() => parseTemplateDetail({ ...row })).toThrow()
    expect(() => parseVariables({ variables: [1] })).toThrow()
    expect(() => parseExport({ format: 'pdf', content: '' })).toThrow()
    expect(() => parseExport({ format: 'mjml' })).toThrow()
    expect(() => parseTemplateRef(null)).toThrow()
  })
})

describe('the template types', () => {
  it('knows the three types and their labels', () => {
    expect(isEmailType('magic_link')).toBe(true)
    expect(isEmailType('welcome')).toBe(false)
    expect(emailTypeLabel('reset_password')).toBe('Reset password')
    expect(emailTypeLabel('magic_link')).toBe('Magic link')
    expect(emailTypeLabel('email_verification')).toBe('Email verification')
  })
})

describe('the template validators', () => {
  it('checks the name', () => {
    expect(nameError('  ')).toBeDefined()
    expect(nameError('a'.repeat(MAX_TEMPLATE_NAME + 1))).toBeDefined()
    expect(nameError('a\u0000b')).toBeDefined()
    expect(nameError(' Welcome ')).toBeUndefined()
    expect(nameError('a'.repeat(MAX_TEMPLATE_NAME))).toBeUndefined()
  })

  it('checks the MJML in bytes', () => {
    expect(mjmlError('  \n')).toBeDefined()
    expect(mjmlError('<mjml/>')).toBeUndefined()
    expect(mjmlError('a'.repeat(MAX_MJML_BYTES))).toBeUndefined()
    expect(mjmlError('a'.repeat(MAX_MJML_BYTES + 1))).toBeDefined()
    expect(mjmlError('é'.repeat(MAX_MJML_BYTES / 2 + 1))).toBeDefined()
  })

  it('collects the errors of a draft', () => {
    const empty = templateDraftErrors(emptyTemplateDraft())
    expect(Object.keys(empty).sort()).toEqual(['mjml', 'name'])
    expect(hasTemplateErrors(empty)).toBe(true)
    expect(
      hasTemplateErrors(templateDraftErrors({ name: 'a', emailType: 'magic_link', mjml: 'x' }))
    ).toBe(false)
  })
})

describe('the template operations', () => {
  it('builds the list operation, with or without a type', () => {
    expect(listOperation(2, 10, undefined)).toEqual({
      type: 'email_templates.list',
      page: 2,
      limit: 10,
    })
    expect(listOperation(1, 25, 'magic_link')).toEqual({
      type: 'email_templates.list',
      page: 1,
      limit: 25,
      email_type: 'magic_link',
    })
  })

  it('builds create, rename and export', () => {
    expect(createOperation({ name: ' A ', emailType: 'magic_link', mjml: '<mjml/>' })).toEqual({
      type: 'email_templates.create',
      name: 'A',
      email_type: 'magic_link',
      mjml: '<mjml/>',
    })
    expect(
      createOperation({ name: ' A ', emailType: 'magic_link', structure: { children: [] } })
    ).toEqual({
      type: 'email_templates.create',
      name: 'A',
      email_type: 'magic_link',
      structure: { children: [] },
    })
    expect(renameOperation('t1', ' B ')).toEqual({
      type: 'email_templates.rename',
      id: 't1',
      name: 'B',
    })
    expect(exportOperation('t1', 'json')).toEqual({
      type: 'email_templates.export',
      id: 't1',
      format: 'json',
    })
  })
})

describe('the update operation', () => {
  it('sends the structure, with the name only when there is one', () => {
    const structure = { children: [] }
    expect(updateOperation('t1', structure, undefined)).toEqual({
      type: 'email_templates.update',
      id: 't1',
      structure,
    })
    expect(updateOperation('t1', structure, '')).toEqual({
      type: 'email_templates.update',
      id: 't1',
      structure,
    })
    expect(updateOperation('t1', structure, ' Welcome ')).toEqual({
      type: 'email_templates.update',
      id: 't1',
      structure,
      name: 'Welcome',
    })
  })
})

describe('the export file helpers', () => {
  it('names the file after the template', () => {
    expect(exportFileName('Welcome mail!', 'mjml')).toBe('welcome-mail.mjml')
    expect(exportFileName('Réinitialiser', 'json')).toBe('reinitialiser.json')
    expect(exportFileName('../..//', 'json')).toBe('email-template.json')
    expect(exportFileName('a'.repeat(200), 'mjml')).toBe(`${'a'.repeat(60)}.mjml`)
  })

  it('picks the mime type', () => {
    expect(exportMime('json')).toContain('application/json')
    expect(exportMime('mjml')).toContain('text/plain')
  })
})
