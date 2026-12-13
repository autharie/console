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

const MAX_MESSAGE = 300

const CODE_MESSAGES: Readonly<Record<string, string>> = {
  E_REGION_NOT_BUILDABLE:
    'The platform cannot build a cluster in this region yet. Choose another region.',
  E_OFFER_OUT_OF_STOCK: 'This offer is out of stock. Try again later or choose another offer.',
}

function parseBody(text: string): ErrorBody {
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null ? (value as ErrorBody) : {}
  } catch {
    return {}
  }
}

export async function parseApiError(response: Response): Promise<ApiError> {
  const text = await response.text().catch(() => '')
  const body = parseBody(text)
  const code = typeof body.code === 'string' ? body.code.slice(0, 100) : `E_HTTP_${response.status}`
  const message =
    CODE_MESSAGES[code] ??
    (typeof body.message === 'string' && body.message
      ? body.message.slice(0, MAX_MESSAGE)
      : `Request failed (${response.status})`)
  return new ApiError(response.status, code, message)
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError
