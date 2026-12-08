let held: { orgId: string; secret: string } | undefined
let viewers = 0
let reopen: (() => void) | undefined

export function onUnseenSecret(open: () => void) {
  reopen = open
}

export function holdSecret(orgId: string, secret: string) {
  held = { orgId, secret }
  if (viewers === 0) reopen?.()
}

export function takeSecret(orgId: string): string | undefined {
  const secret = held?.orgId === orgId ? held.secret : undefined
  if (secret !== undefined) held = undefined
  return secret
}

export function watchSecrets(): () => void {
  viewers += 1
  return () => {
    viewers -= 1
  }
}
