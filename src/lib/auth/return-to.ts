const BLOCKED_PREFIXES = ['/signin', '/callback']
const hasControl = (value: string) =>
  [...value].some((char) => {
    const code = char.charCodeAt(0)
    return code < 0x20 || code === 0x7f
  })

function hasForbidden(value: string): boolean {
  const bad = (text: string) => text.includes('\\') || hasControl(text)
  if (bad(value)) return true
  try {
    return bad(decodeURIComponent(value))
  } catch {
    return true
  }
}

export function parseReturnTo(value: string | null | undefined, origin: string): string | null {
  if (!value || !value.startsWith('/') || hasForbidden(value)) return null
  let url: URL
  try {
    url = new URL(value, origin)
  } catch {
    return null
  }
  if (url.origin !== origin) return null
  const blocked = BLOCKED_PREFIXES.some(
    (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
  )
  if (blocked) return null
  return `${url.pathname}${url.search}${url.hash}`
}
