export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export const ago = (ms: number) => new Date(Date.now() - ms).toISOString()
export const ahead = (ms: number) => new Date(Date.now() + ms).toISOString()
