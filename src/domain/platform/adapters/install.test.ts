import { describe, expect, it } from 'vitest'

import { installCommand, shellQuote } from './install'

describe('installCommand', () => {
  it('keeps a plain token as is', () => {
    expect(installCommand('abc.DEF_1~2-3')).toBe(
      'curl -sfL https://get.autharie.cloud/operator | TOKEN=abc.DEF_1~2-3 sh -'
    )
  })

  it('single-quotes a token with shell metacharacters', () => {
    expect(shellQuote('a b')).toBe(`'a b'`)
    expect(shellQuote('x; rm -rf /')).toBe(`'x; rm -rf /'`)
    expect(shellQuote('$(id)')).toBe(`'$(id)'`)
    expect(shellQuote('')).toBe(`''`)
  })

  it('escapes a single quote inside the token', () => {
    expect(shellQuote(`a'b`)).toBe(`'a'\\''b'`)
    expect(installCommand(`'; id; '`)).toContain(`TOKEN=''\\''; id; '\\'''`)
  })
})
