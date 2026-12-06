import { describe, expect, it } from 'vitest'

import { ADMIN_CLIENT_ID, curlCommands, REPLACE_WARNING, tokenUrlOf } from './admin-access'

const HOST = 'acme.example.com'

describe('admin access commands', () => {
  it('targets the master realm token endpoint of the deployment API', () => {
    expect(tokenUrlOf(HOST)).toBe(
      'https://acme.example.com/api/realms/master/protocol/openid-connect/token'
    )
  })

  it('uses placeholders and the admin routes of the master realm', () => {
    const text = curlCommands(HOST)
    expect(text).toContain('$CLIENT_SECRET')
    expect(text).toContain('$EMAIL')
    expect(text).toContain('$PASSWORD')
    expect(text).toContain(`client_id=${ADMIN_CLIENT_ID}`)
    expect(text).toContain("https://acme.example.com/api/realms/master/users'")
    expect(text).toContain('/reset-password')
    expect(text).toContain('temporary: false')
    expect(text).toContain('/roles/$ROLE_ID')
    expect(text).toContain('roles?qualified_name=autharie-admin&scope=realm')
  })

  it('warns that a new issue replaces the previous secret', () => {
    expect(REPLACE_WARNING).toContain('replaces')
  })
})
