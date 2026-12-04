export const invitationLink = (origin: string, token: string): string =>
  `${origin}/invitations/accept#token=${encodeURIComponent(token)}`
