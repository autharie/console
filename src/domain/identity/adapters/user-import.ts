import { isEmail } from '../lib/text'

export type ImportRow = { email: string; first: string; last: string }

export type ParsedUsersCsv = {
  rows: ImportRow[]
  invalid: number
  missingEmailColumn: boolean
}

const HEADERS = {
  email: ['email', 'mail', 'emailaddress'],
  first: ['givenname', 'firstname', 'first'],
  last: ['familyname', 'lastname', 'last'],
}

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '')

function splitLine(line: string, delimiter: string) {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const char = line.charAt(i)
    if (quoted) {
      if (char === '"' && line.charAt(i + 1) === '"') {
        cell += '"'
        i += 1
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === delimiter) {
      cells.push(cell)
      cell = ''
    } else cell += char
  }
  cells.push(cell)
  return cells.map((value) => value.trim())
}

export function parseUsersCsv(text: string): ParsedUsersCsv {
  const lines = text
    .replace(/^﻿/, '')
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim() !== '')
  const [head = '', ...body] = lines
  const delimiter = head.includes(';') && !head.includes(',') ? ';' : ','
  const names = splitLine(head, delimiter).map(normalize)
  const at = (keys: string[]) => names.findIndex((name) => keys.includes(name))
  const email = at(HEADERS.email)
  if (email < 0) return { rows: [], invalid: 0, missingEmailColumn: true }
  const first = at(HEADERS.first)
  const last = at(HEADERS.last)
  const rows: ImportRow[] = []
  let invalid = 0
  for (const line of body) {
    const cells = splitLine(line, delimiter)
    const address = cells[email] ?? ''
    if (!isEmail(address)) {
      invalid += 1
      continue
    }
    rows.push({
      email: address,
      first: first < 0 ? '' : (cells[first] ?? ''),
      last: last < 0 ? '' : (cells[last] ?? ''),
    })
  }
  return { rows, invalid, missingEmailColumn: false }
}
