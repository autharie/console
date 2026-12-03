export const SIGN_IN_ERRORS = {
  callback_failed: 'The identity provider did not return a valid session. Try again.',
  session_rejected: 'The API keeps rejecting your session. Sign in again or contact an admin.',
  provider_unreachable: 'Could not reach the identity provider. Try again.',
} as const

export type SignInErrorCode = keyof typeof SIGN_IN_ERRORS

export function signInErrorCopy(code: string | null | undefined): string | null {
  if (!code) return null
  return Object.hasOwn(SIGN_IN_ERRORS, code)
    ? SIGN_IN_ERRORS[code as SignInErrorCode]
    : SIGN_IN_ERRORS.callback_failed
}

export const signInErrorHref = (code: SignInErrorCode) => `/signin?error=${code}`
