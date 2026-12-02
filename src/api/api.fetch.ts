/**
 * The one piece of the console's fetch layer the copied domain code still
 * asks for: it narrows an error by status. Nothing in this app makes a
 * request, so nothing ever throws one.
 */
export class ApiRequestError extends Error {
  readonly status: number
  readonly code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}
