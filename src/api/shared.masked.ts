import { parseMaskedJson } from '@/domain/shared/adapters/permissions'
import { appConfig } from '@/lib/config'

import { send } from './http'

type MaskedRead = { path: string; params?: Record<string, string>; signal?: AbortSignal }

export const readWithMasks = async <T>({ path, params, signal }: MaskedRead): Promise<T> => {
  const response = await send('get', `${appConfig().apiUrl}${path}`, { path: params, signal })
  return parseMaskedJson<T>(await response.text())
}
