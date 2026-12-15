export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export const IMAGE_ACCEPT = IMAGE_TYPES.join(',')

export function imageProblem(file: { size: number; type: string }): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a PNG, JPEG or WebP image.'
  if (file.size > MAX_IMAGE_BYTES) return 'Use an image of 2 MB or less.'
  return null
}
