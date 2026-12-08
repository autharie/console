export function realmIssuer(hostname: string | undefined, realmName: string | undefined): string {
  if (!hostname) return ''
  const base = `https://${hostname}`
  return realmName ? `${base}/realms/${realmName}` : base
}
