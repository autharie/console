export type AcceptFailure = { title: string; message: string }

const TITLES: Record<number, string> = {
  403: 'This invitation is for another address',
  404: 'Invitation not found',
  409: 'Invitation no longer valid',
}

export const INCOMPLETE_LINK: AcceptFailure = {
  title: 'This link is incomplete',
  message: 'The invitation token is missing. Open the full link from your invitation email.',
}

export function tokenFromHash(hash: string): string | null {
  const token = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash).get('token')
  return token ? token : null
}

export const acceptFailure = (status: number, message: string): AcceptFailure => ({
  title: TITLES[status] ?? 'Could not accept the invitation',
  message,
})
