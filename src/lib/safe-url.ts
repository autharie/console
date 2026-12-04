export const safeExternalUrl = (
  value: string | null | undefined,
  allowedHosts?: ReadonlyArray<string>
): string | null => {
  if (!value) return null
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  if (parsed.username || parsed.password) return null
  if (allowedHosts) {
    const host = parsed.hostname.toLowerCase()
    const allowed = allowedHosts.some((h) => {
      const base = h.toLowerCase()
      return host === base || host.endsWith(`.${base}`)
    })
    if (!allowed) return null
  }
  return parsed.href
}
