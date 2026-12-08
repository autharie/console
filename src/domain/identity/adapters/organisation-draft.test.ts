import { describe, expect, it } from 'vitest'

import type { OrganisationSummary } from './iam-result'
import {
  aliasError,
  buildOrganisationUpdate,
  changedFieldErrors,
  createOperation,
  descriptionError,
  domainError,
  editAlias,
  emptyOrganisationDraft,
  followAlias,
  hasOrganisationErrors,
  isAliasRejection,
  isDomainRejection,
  isEmptyUpdate,
  nameError,
  organisationDraftErrors,
  organisationDraftFromOrganisation,
  redirectUrlError,
  slugifyAlias,
  updateOperation,
} from './organisation-draft'

const org: OrganisationSummary = {
  id: 'o1',
  name: 'Clinique Sud',
  alias: 'clinique-sud',
  description: 'Sud clinic',
  domain: 'clinique-sud.fr',
  enabled: true,
  redirectUrl: 'https://app.clinique-sud.fr/cb',
  createdAt: '2026-12-08T10:00:00Z',
}

describe('the organisation validators', () => {
  it('asks for a name of 1 to 100 characters without control characters', () => {
    expect(nameError('  ')).toBeDefined()
    expect(nameError('a'.repeat(101))).toBeDefined()
    expect(nameError('a'.repeat(100))).toBeUndefined()
    expect(nameError('a\u0007b')).toBeDefined()
    expect(nameError(' Clinique Sud ')).toBeUndefined()
  })

  it('applies the alias rule', () => {
    expect(aliasError('')).toBeDefined()
    expect(aliasError('Clinique')).toBeDefined()
    expect(aliasError('-sud')).toBeDefined()
    expect(aliasError('sud_1')).toBeDefined()
    expect(aliasError('a'.repeat(64))).toBeDefined()
    expect(aliasError('a'.repeat(63))).toBeUndefined()
    expect(aliasError('0-sud')).toBeUndefined()
  })

  it('limits the description to 500 characters without control characters', () => {
    expect(descriptionError('')).toBeUndefined()
    expect(descriptionError('a'.repeat(501))).toBeDefined()
    expect(descriptionError('a\nb')).toBeDefined()
  })

  it('accepts an empty domain or a lowercased hostname', () => {
    expect(domainError('')).toBeUndefined()
    expect(domainError(' Clinique-Sud.fr ')).toBeUndefined()
    expect(domainError('localhost')).toBeUndefined()
    expect(domainError('a b.fr')).toBeDefined()
    expect(domainError('a_b.fr')).toBeDefined()
    expect(domainError('.fr')).toBeDefined()
    expect(domainError('a..fr')).toBeDefined()
    expect(domainError('-a.fr')).toBeDefined()
    expect(domainError('a.fr-')).toBeDefined()
    expect(domainError(`${'a'.repeat(251)}.fr`)).toBeDefined()
    expect(domainError(`${'a'.repeat(63)}.fr`)).toBeUndefined()
    expect(domainError(`${'a'.repeat(64)}.fr`)).toBeDefined()
  })

  it('refuses C1 control characters like the API', () => {
    expect(descriptionError('a\u0085b')).toBeDefined()
    expect(nameError('a\u009fb')).toBeDefined()
  })

  it('accepts an empty redirect URL, https, or http on a loopback host', () => {
    expect(redirectUrlError('')).toBeUndefined()
    expect(redirectUrlError('https://app.example.com/cb?x=1')).toBeUndefined()
    expect(redirectUrlError('http://localhost:3000/cb')).toBeUndefined()
    expect(redirectUrlError('http://127.0.0.1/cb')).toBeUndefined()
    expect(redirectUrlError('http://[::1]/cb')).toBeUndefined()
    expect(redirectUrlError('http://example.com/cb')).toBeDefined()
    expect(redirectUrlError('ftp://example.com')).toBeDefined()
    expect(redirectUrlError('example.com')).toBeDefined()
    expect(redirectUrlError('https://example.com/cb#top')).toBeDefined()
    expect(redirectUrlError(`https://example.com/${'a'.repeat(2048)}`)).toBeDefined()
  })

  it('refuses the redirect URLs the API refuses even when a browser would fix them', () => {
    expect(redirectUrlError('HTTPS://app.example.com/cb')).toBeUndefined()
    expect(redirectUrlError('HTTP://LOCALHOST/cb')).toBeUndefined()
    expect(redirectUrlError('https:/app.example.com')).toBeDefined()
    expect(redirectUrlError('https:app.example.com')).toBeDefined()
    expect(redirectUrlError('https://user:pass@app.example.com')).toBeDefined()
    expect(redirectUrlError('https://app example.com')).toBeDefined()
    expect(redirectUrlError('https://app.example.com:99999')).toBeDefined()
    expect(redirectUrlError('https://app.example.com:')).toBeDefined()
    expect(redirectUrlError('https://')).toBeDefined()
    expect(redirectUrlError('http://127.0.0.256/cb')).toBeDefined()
  })

  it('checks only the fields an edit changes', () => {
    const stored = { ...org, domain: 'bad domain', redirectUrl: 'http://legacy.example.com' }
    const draft = organisationDraftFromOrganisation(stored)
    expect(changedFieldErrors(stored, draft)).toEqual({})
    expect(Object.keys(changedFieldErrors(stored, { ...draft, alias: 'BAD' }))).toEqual(['alias'])
    expect(Object.keys(changedFieldErrors(stored, { ...draft, domain: 'still bad' }))).toEqual([
      'domain',
    ])
  })

  it('gathers the errors of a draft', () => {
    expect(hasOrganisationErrors(organisationDraftErrors(emptyOrganisationDraft()))).toBe(true)
    const errors = organisationDraftErrors({
      ...emptyOrganisationDraft(),
      name: 'Sud',
      alias: 'BAD',
      domain: 'x y',
      redirectUrl: 'nope',
    })
    expect(Object.keys(errors).sort()).toEqual(['alias', 'domain', 'redirectUrl'])
    expect(
      hasOrganisationErrors(organisationDraftErrors(organisationDraftFromOrganisation(org)))
    ).toBe(false)
  })
})

describe('the alias that follows the name', () => {
  it('slugifies a name into the alias rule', () => {
    expect(slugifyAlias('Clinique Sud')).toBe('clinique-sud')
    expect(slugifyAlias('  Café  Médecin !! ')).toBe('cafe-medecin')
    expect(slugifyAlias('a_b')).toBe('a-b')
    expect(slugifyAlias('---X---')).toBe('x')
    expect(slugifyAlias('???')).toBe('')
    expect(slugifyAlias('a'.repeat(80))).toHaveLength(63)
    expect(slugifyAlias(`${'a'.repeat(62)} b`)).toBe('a'.repeat(62))
  })

  it('follows the name until the alias is edited', () => {
    const followed = followAlias({ value: '', manual: false }, 'Clinique Sud')
    expect(followed).toEqual({ value: 'clinique-sud', manual: false })
    const edited = editAlias('sud')
    expect(edited).toEqual({ value: 'sud', manual: true })
    expect(followAlias(edited, 'Other name')).toBe(edited)
  })
})

describe('the rejections that name a field', () => {
  it('recognises an alias already taken', () => {
    expect(isAliasRejection('organization alias already exists')).toBe(true)
    expect(isAliasRejection('Alias is already taken')).toBe(true)
    expect(isAliasRejection('domain already exists')).toBe(false)
    expect(isAliasRejection('the realm was not found')).toBe(false)
  })

  it('recognises a domain already taken', () => {
    expect(isDomainRejection('domain already in use')).toBe(true)
    expect(isDomainRejection('Domain is taken')).toBe(true)
    expect(isDomainRejection('alias already exists')).toBe(false)
  })
})

describe('the organisation update', () => {
  it('has no change when untouched', () => {
    const update = buildOrganisationUpdate(org, organisationDraftFromOrganisation(org))
    expect(update).toEqual({})
    expect(isEmptyUpdate(update)).toBe(true)
  })

  it('ignores whitespace and domain case', () => {
    const draft = {
      ...organisationDraftFromOrganisation(org),
      name: ' Clinique Sud ',
      domain: ' Clinique-Sud.FR ',
    }
    expect(buildOrganisationUpdate(org, draft)).toEqual({})
  })

  it('carries only the fields that changed', () => {
    const draft = {
      ...organisationDraftFromOrganisation(org),
      name: 'Clinique du Sud',
      alias: 'sud',
      enabled: false,
    }
    expect(buildOrganisationUpdate(org, draft)).toEqual({
      name: 'Clinique du Sud',
      alias: 'sud',
      enabled: false,
    })
  })

  it('sends null to clear the description, the domain or the redirect URL', () => {
    const draft = {
      ...organisationDraftFromOrganisation(org),
      description: '  ',
      domain: '',
      redirectUrl: '',
    }
    expect(buildOrganisationUpdate(org, draft)).toEqual({
      description: null,
      domain: null,
      redirectUrl: null,
    })
  })

  it('sets a description, domain and redirect URL where there were none', () => {
    const bare = { ...org, description: '', domain: '', redirectUrl: '' }
    const draft = {
      ...organisationDraftFromOrganisation(bare),
      description: ' hi ',
      domain: 'A.fr',
      redirectUrl: ' https://a.fr/cb ',
    }
    expect(buildOrganisationUpdate(bare, draft)).toEqual({
      description: 'hi',
      domain: 'a.fr',
      redirectUrl: 'https://a.fr/cb',
    })
  })
})

describe('the organisation operations', () => {
  it('builds create with only what was filled', () => {
    expect(createOperation({ ...emptyOrganisationDraft(), name: ' Sud ', alias: 'sud' })).toEqual({
      type: 'organisations.create',
      name: 'Sud',
      alias: 'sud',
      enabled: true,
    })
    expect(
      createOperation({
        name: 'Sud',
        alias: 'sud',
        description: ' d ',
        domain: 'Sud.FR',
        redirectUrl: 'https://sud.fr/cb',
        enabled: false,
      })
    ).toEqual({
      type: 'organisations.create',
      name: 'Sud',
      alias: 'sud',
      description: 'd',
      domain: 'sud.fr',
      redirect_url: 'https://sud.fr/cb',
      enabled: false,
    })
  })

  it('builds update with the snake case names and the nulls', () => {
    expect(
      updateOperation('o1', { alias: 'sud', description: null, redirectUrl: null, enabled: true })
    ).toEqual({
      type: 'organisations.update',
      id: 'o1',
      alias: 'sud',
      description: null,
      redirect_url: null,
      enabled: true,
    })
    expect(updateOperation('o1', { name: 'N' })).toEqual({
      type: 'organisations.update',
      id: 'o1',
      name: 'N',
    })
  })
})
