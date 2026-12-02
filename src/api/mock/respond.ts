const LATENCY_MS = 120

export function respond<T>(value: T, delay = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(value)), delay)
  })
}

export function nextId(prefix: string, taken: readonly { id: string }[]): string {
  return `${prefix}_${taken.length + 1}`
}
