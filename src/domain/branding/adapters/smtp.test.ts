import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import type { EmailValues } from '../pages/ui/email-page'
import {
  PASSWORD_MASK,
  encryptionFor,
  smtpBadge,
  smtpBodyFromValues,
  splitFrom,
  valuesFromSmtp,
} from './smtp'

const base: EmailValues = {
  host: 'h',
  port: '1',
  username: 'u',
  password: 'p',
  token: 'tok',
  accessKey: 'ak',
  region: 'eu-west-3',
  from: 'f',
}

const view: Schemas.SmtpView = {
  host: 'smtp.acme.fr',
  port: 465,
  encryption: 'tls',
  username: 'bot',
  from_name: 'Acme Santé',
  from_email: 'no-reply@acme.fr',
  password_set: true,
  state: { phase: 'Applied' },
  updated_at: '2026-01-01T00:00:00Z',
}

describe('smtp adapter', () => {
  it('chooses encryption from the port', () => {
    expect(encryptionFor(587)).toBe('starttls')
    expect(encryptionFor(465)).toBe('tls')
    expect(encryptionFor(25)).toBe('none')
  })

  it('splits the from string', () => {
    expect(splitFrom('Acme Santé <no-reply@acme.fr>')).toEqual({
      name: 'Acme Santé',
      email: 'no-reply@acme.fr',
    })
    expect(splitFrom('"Acme, Inc" <a@b.fr>')).toEqual({ name: 'Acme, Inc', email: 'a@b.fr' })
    expect(splitFrom('a@b.fr')).toEqual({ name: '', email: 'a@b.fr' })
  })

  it('maps a view to form values with the password masked', () => {
    const values = valuesFromSmtp(view, base)
    expect(values).toMatchObject({
      host: 'smtp.acme.fr',
      port: '465',
      username: 'bot',
      password: PASSWORD_MASK,
      from: 'Acme Santé <no-reply@acme.fr>',
      token: 'tok',
    })
  })

  it('maps no provider to an empty form', () => {
    expect(valuesFromSmtp(null, base)).toMatchObject({ host: '', port: '', password: '', from: '' })
    expect(valuesFromSmtp({ ...view, password_set: false }, base).password).toBe('')
  })

  it('never sends the mask or an empty password', () => {
    const masked = smtpBodyFromValues({
      ...base,
      port: '587',
      password: PASSWORD_MASK,
      from: 'A <a@b.fr>',
    })
    expect(masked).not.toHaveProperty('password')
    expect(masked).toMatchObject({
      port: 587,
      encryption: 'starttls',
      from_name: 'A',
      from_email: 'a@b.fr',
    })
    expect(smtpBodyFromValues({ ...base, password: '' })).not.toHaveProperty('password')
    expect(smtpBodyFromValues({ ...base, password: 'new' })).toHaveProperty('password', 'new')
  })

  it('maps the state to a badge', () => {
    expect(smtpBadge({ phase: 'Applied' })).toEqual({ tone: 'ok', label: 'Applied' })
    expect(smtpBadge({ phase: 'Pending' })).toEqual({ tone: 'in', label: 'Pending' })
    expect(smtpBadge({ phase: 'Failed', message: 'bad host' })).toEqual({
      tone: 'er',
      label: 'Failed: bad host',
    })
  })
})
