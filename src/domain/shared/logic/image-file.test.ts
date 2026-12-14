import { describe, expect, it } from 'vitest'

import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, imageProblem } from './image-file'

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
})
