export type Edge = 'left' | 'right' | 'center'

export const edgeOf = (i: number, n: number, margin: number): Edge =>
  i < margin ? 'left' : i > n - 1 - margin ? 'right' : 'center'
