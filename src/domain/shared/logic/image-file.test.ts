import { describe, expect, it } from 'vitest'

import {
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  PORTAL_IMAGE_ACCEPT,
  imageProblem,
  portalImageProblem,
} from './image-file'

describe('imageProblem', () => {
  it('accepts PNG, JPEG and WebP up to the limit', () => {
    expect(imageProblem({ type: 'image/png', size: MAX_IMAGE_BYTES })).toBeNull()
    expect(imageProblem({ type: 'image/jpeg', size: 10 })).toBeNull()
    expect(imageProblem({ type: 'image/webp', size: 10 })).toBeNull()
  })

  it('refuses a 3 MB file', () => {
    expect(imageProblem({ type: 'image/png', size: 3 * 1024 * 1024 })).toBe(
      'Use an image of 2 MB or less.'
    )
  })

  it('refuses an SVG', () => {
    expect(imageProblem({ type: 'image/svg+xml', size: 10 })).toBe('Use a PNG, JPEG or WebP image.')
  })

  it('lists the three types for the file picker', () => {
    expect(IMAGE_ACCEPT).toBe('image/png,image/jpeg,image/webp')
  })

  it('lists the four types for the portal file picker', () => {
    expect(PORTAL_IMAGE_ACCEPT).toBe('image/png,image/jpeg,image/webp,image/svg+xml')
  })
})

describe('portalImageProblem', () => {
  const svg = { type: 'image/svg+xml', size: 10, name: 'logo.svg' }

  it('accepts an svg that the announcement check refuses', () => {
    expect(portalImageProblem(svg)).toBeNull()
    expect(imageProblem(svg)).toBe('Use a PNG, JPEG or WebP image.')
  })

  it('accepts an svg with an empty type by its name', () => {
    expect(portalImageProblem({ type: '', size: 10, name: 'Logo.SVG' })).toBeNull()
    expect(imageProblem({ type: '', size: 10, name: 'logo.svg' })).not.toBeNull()
  })

  it('refuses an empty type that is not an svg name', () => {
    const message = 'Use a PNG, JPEG, WebP or SVG image.'
    expect(portalImageProblem({ type: '', size: 10, name: 'logo.png' })).toBe(message)
    expect(portalImageProblem({ type: '', size: 10 })).toBe(message)
  })

  it('refuses an oversized svg', () => {
    expect(portalImageProblem({ ...svg, size: MAX_IMAGE_BYTES + 1 })).toBe(
      'Use an image of 2 MB or less.'
    )
  })
})
