import { describe, expect, it } from 'vitest'

import { adminConsoleUrl } from './admin-console'

describe('adminConsoleUrl', () => {
  it('opens the admin console of the master realm on the deployment host', () => {
    expect(adminConsoleUrl('baptiste.autharie.fr')).toBe(
      'https://baptiste.autharie.fr/realms/master/overview'
    )
  })

  it('has no url without a host', () => {
    expect(adminConsoleUrl('')).toBeNull()
  })
})
