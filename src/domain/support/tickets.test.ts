import { describe, expect, it } from 'vitest'

import { isAnswered, isOverdue, minutesToDue, sortForStaff } from './tickets'
import type { Ticket } from './types'

const ticket = (patch: Partial<Ticket>): Ticket => ({
  id: 't',
  reference: 'SUP-1',
  orgId: 'o',
  orgName: 'O',
  type: 'dep',
  category: 'other',
  severity: 'blocked',
  subject: 's',
  status: 'open',
  createdAt: 0,
  updatedAt: 0,
  requester: 'r',
  context: {},
  hints: {},
  messages: [],
  ...patch,
})

describe('tickets', () => {
  it('is overdue only while open past the target', () => {
    const day = 24 * 36e5
    expect(isOverdue(ticket({}), day)).toBe(true)
    expect(isOverdue(ticket({}), 0)).toBe(false)
    expect(isOverdue(ticket({ status: 'wait' }), day)).toBe(false)
  })

  it('counts minutes to the target', () => {
    expect(minutesToDue(ticket({}), 0)).toBeGreaterThan(0)
  })

  it('treats waiting and done as answered', () => {
    expect(isAnswered(ticket({ status: 'open' }))).toBe(false)
    expect(isAnswered(ticket({ status: 'wait' }))).toBe(true)
    expect(isAnswered(ticket({ status: 'done' }))).toBe(true)
  })

  it('puts open tickets first', () => {
    const rows = sortForStaff([ticket({ id: 'a', status: 'done' }), ticket({ id: 'b' })])
    expect(rows.map((t) => t.id)).toEqual(['b', 'a'])
  })
})
