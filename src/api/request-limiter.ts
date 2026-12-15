export type Limited = <T>(task: () => Promise<T>, signal?: AbortSignal) => Promise<T>

const cancellation = (signal: AbortSignal): unknown => signal.reason ?? new Error('cancelled')

export function createLimiter(limit: number): Limited {
  let running = 0
  const waiting: Array<() => void> = []

  const release = () => {
    const next = waiting.shift()
    if (next) next()
    else running -= 1
  }

  const slot = (signal?: AbortSignal): Promise<void> => {
    if (signal?.aborted) return Promise.reject(cancellation(signal))
    if (running < limit) {
      running += 1
      return Promise.resolve()
    }
    return new Promise<void>((resolve, reject) => {
      const start = () => {
        signal?.removeEventListener('abort', cancel)
        resolve()
      }
      const cancel = () => {
        const index = waiting.indexOf(start)
        if (index >= 0) waiting.splice(index, 1)
        reject(signal ? cancellation(signal) : new Error('cancelled'))
      }
      waiting.push(start)
      signal?.addEventListener('abort', cancel, { once: true })
    })
  }

  return async (task, signal) => {
    await slot(signal)
    try {
      return await task()
    } finally {
      release()
    }
  }
}
