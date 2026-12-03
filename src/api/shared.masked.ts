import { parseMaskedJson } from '@/domain/shared/adapters/permissions'

import { API_URL, send } from './http'

type MaskedRead = { path: string; params?: Record<string, string>; signal?: AbortSignal }

export const readWithMasks = async <T>({ path, params, signal }: MaskedRead): Promise<T> => {
  const response = await send('get', `${API_URL}${path}`, { path: params, signal })
  return parseMaskedJson<T>(await response.text())
}
