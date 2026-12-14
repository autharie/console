import { portalImageProblem } from '@/domain/shared/logic/image-file'

import { LIBRARY_FULL_REASON, libraryIsFull, type PortalImage } from '../adapters/portal-image'

type Upload = {
  count: number
  send: (file: File) => Promise<PortalImage>
  setSource: (url: string) => void
}

export async function uploadPortalImage(
  file: File,
  { count, send, setSource }: Upload
): Promise<string | null> {
  const problem = portalImageProblem(file) ?? (libraryIsFull(count) ? LIBRARY_FULL_REASON : null)
  if (problem) return problem
  const image = await send(file)
  setSource(image.url)
  return null
}
