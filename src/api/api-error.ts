export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

type ErrorBody = { code?: unknown; message?: unknown }

export async function parseApiError(response: Response): Promise<ApiError> {
  const text = await response.text().catch(() => '')
  let body: ErrorBody = {}
  try {
    body = JSON.parse(text) as ErrorBody
  } catch {
    body = {}
  }
  const code = typeof body.code === 'string' ? body.code : `E_HTTP_${response.status}`
  const message =
    typeof body.message === 'string' && body.message
      ? body.message
      : text || response.statusText || `Request failed with status ${response.status}`
  return new ApiError(response.status, code, message)
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError
