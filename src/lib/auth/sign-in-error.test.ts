import { describe, expect, it } from 'vitest'

import { SIGN_IN_ERRORS, signInErrorCopy, signInErrorHref } from './sign-in-error'

describe('signInErrorCopy', () => {
  it('maps a known code to static copy', () => {
    expect(signInErrorCopy('session_rejected')).toBe(SIGN_IN_ERRORS.session_rejected)
  })

  it('never echoes free text from the query string', () => {
    expect(signInErrorCopy('<b>pay now</b>')).toBe(SIGN_IN_ERRORS.callback_failed)
    expect(signInErrorCopy('toString')).toBe(SIGN_IN_ERRORS.callback_failed)
    expect(signInErrorCopy('constructor')).toBe(SIGN_IN_ERRORS.callback_failed)
  })

  it('returns null without a code', () => {
    expect(signInErrorCopy(null)).toBeNull()
    expect(signInErrorCopy('')).toBeNull()
  })

  it('builds the redirect href from a code', () => {
    expect(signInErrorHref('callback_failed')).toBe('/signin?error=callback_failed')
  })
})
