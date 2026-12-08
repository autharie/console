import { describe, expect, it } from 'vitest'

import { parseUsersCsv } from './user-import'

describe('parseUsersCsv', () => {
  it('reads email and names by header, trimmed', () => {
    const result = parseUsersCsv('email,given_name,family_name\n a@b.fr , Julie , Blanc \n')
    expect(result).toEqual({
      rows: [{ email: 'a@b.fr', first: 'Julie', last: 'Blanc' }],
      invalid: 0,
      missingEmailColumn: false,
    })
  })

  it('skips empty lines and handles CRLF', () => {
    const result = parseUsersCsv('email\r\n\r\na@b.fr\r\n   \r\nc@d.fr\r\n')
    expect(result.rows.map((r) => r.email)).toEqual(['a@b.fr', 'c@d.fr'])
  })

  it('makes names optional and accepts alternate headers and order', () => {
    const result = parseUsersCsv('Last Name;Email;firstname\nBlanc;a@b.fr;Julie\nX;c@d.fr;')
    expect(result.rows).toEqual([
      { email: 'a@b.fr', first: 'Julie', last: 'Blanc' },
      { email: 'c@d.fr', first: '', last: 'X' },
    ])
  })

  it('counts rows with a missing or invalid email', () => {
    const result = parseUsersCsv('email,given_name\n,Julie\nnot-an-email,Karim\nok@b.fr,Lucie')
    expect(result.rows).toEqual([{ email: 'ok@b.fr', first: 'Lucie', last: '' }])
    expect(result.invalid).toBe(2)
  })

  it('handles quoted fields with commas and escaped quotes', () => {
    const result = parseUsersCsv('email,family_name\na@b.fr,"Blanc, ""Jr"""')
    expect(result.rows[0]?.last).toBe('Blanc, "Jr"')
  })

  it('strips a byte order mark', () => {
    const result = parseUsersCsv('﻿email\na@b.fr')
    expect(result.rows).toHaveLength(1)
  })

  it('flags a file without an email column', () => {
    expect(parseUsersCsv('name\nJulie')).toEqual({
      rows: [],
      invalid: 0,
      missingEmailColumn: true,
    })
    expect(parseUsersCsv('').missingEmailColumn).toBe(true)
  })
})
