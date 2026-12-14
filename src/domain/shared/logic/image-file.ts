export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const SVG_TYPE = 'image/svg+xml'

type ImageFile = { size: number; type: string; name?: string }

type ImageRules = { types: readonly string[]; accept: string; message: string }

const rulesOf = (types: readonly string[], accept: string, message: string): ImageRules => ({
  types,
  accept,
  message,
})

const BASE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export const RASTER_IMAGES = rulesOf(
  BASE_TYPES,
  BASE_TYPES.join(','),
  'Use a PNG, JPEG or WebP image.'
)

export const PORTAL_IMAGES = rulesOf(
  [...BASE_TYPES, SVG_TYPE],
  [...BASE_TYPES, SVG_TYPE].join(','),
  'Use a PNG, JPEG, WebP or SVG image.'
)

export const IMAGE_ACCEPT = RASTER_IMAGES.accept

export const PORTAL_IMAGE_ACCEPT = PORTAL_IMAGES.accept

const typeAccepted = (file: ImageFile, rules: ImageRules): boolean => {
  if (rules.types.includes(file.type)) return true
  return (
    rules.types.includes(SVG_TYPE) &&
    file.type === '' &&
    !!file.name?.toLowerCase().endsWith('.svg')
  )
}

export function imageProblemFor(file: ImageFile, rules: ImageRules): string | null {
  if (!typeAccepted(file, rules)) return rules.message
  if (file.size > MAX_IMAGE_BYTES) return 'Use an image of 2 MB or less.'
  return null
}

export const imageProblem = (file: ImageFile): string | null => imageProblemFor(file, RASTER_IMAGES)

export const portalImageProblem = (file: ImageFile): string | null =>
  imageProblemFor(file, PORTAL_IMAGES)
