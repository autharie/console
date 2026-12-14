import { describe, expect, it } from 'vitest'

import { createLimiter } from './request-limiter'

type Gate = { promise: Promise<void>; open: () => void }

function gate(): Gate {
  let open = () => {}
  const promise = new Promise<void>((resolve) => {
    open = resolve
  })
  return { promise, open }
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

describe('createLimiter', () => {
  it('never runs more tasks at once than its limit', async () => {
    const run = createLimiter(2)
    const gates = [gate(), gate(), gate(), gate(), gate()]
    let running = 0
    let peak = 0
    const done = gates.map((g) =>
      run(async () => {
        running += 1
        peak = Math.max(peak, running)
        await g.promise
        running -= 1
      })
    )

    await tick()
    expect(running).toBe(2)
    for (const g of gates) {
      g.open()
      await tick()
    }
    await Promise.all(done)

    expect(peak).toBe(2)
  })

  it('starts the waiting tasks in the order they came', async () => {
    const run = createLimiter(1)
    const first = gate()
    const order: string[] = []
    const all = [
      run(async () => {
        order.push('a')
        await first.promise
      }),
      run(async () => void order.push('b')),
      run(async () => void order.push('c')),
    ]

    first.open()
    await Promise.all(all)

    expect(order).toEqual(['a', 'b', 'c'])
  })

  it('frees its slot when a task fails', async () => {
    const run = createLimiter(1)

    await expect(run(() => Promise.reject(new Error('refused')))).rejects.toThrow('refused')

    await expect(run(() => Promise.resolve('next'))).resolves.toBe('next')
  })

  it('drops a waiting task that is cancelled and never starts it', async () => {
    const run = createLimiter(1)
    const first = gate()
    const controller = new AbortController()
    let started = false
    const running = run(() => first.promise)
    const waiting = run(async () => {
      started = true
    }, controller.signal)
    const after = run(() => Promise.resolve('after'))

    controller.abort(new Error('cancelled'))
    await expect(waiting).rejects.toThrow('cancelled')
    first.open()
    await running

    await expect(after).resolves.toBe('after')
    expect(started).toBe(false)
  })

  it('refuses at once a task that comes already cancelled', async () => {
    const run = createLimiter(1)
    const controller = new AbortController()
    controller.abort(new Error('cancelled'))
    let started = false

    await expect(
      run(async () => {
        started = true
      }, controller.signal)
    ).rejects.toThrow('cancelled')
    expect(started).toBe(false)
  })
})
