import { describe, expect, it } from 'vitest'

import {
  MAX_PORTAL_IMAGES,
  imageInUse,
  libraryIsFull,
  parsePortalImages,
  toPortalImage,
} from './portal-image'

const api = {
  id: 'a1',
  url: 'https://cp.example/portal-images/abc',
  content_type: 'image/png' as const,
  size_bytes: 1200,
  created_at: '2026-12-14T10:00:00Z',
}

describe('toPortalImage', () => {
  it('maps the API shape to the console shape', () => {
    expect(toPortalImage(api)).toEqual({
      id: 'a1',
      url: 'https://cp.example/portal-images/abc',
      contentType: 'image/png',
      sizeBytes: 1200,
      createdAt: '2026-12-14T10:00:00Z',
    })
  })

  it('keeps the order of the list', () => {
    const list = parsePortalImages({ data: [api, { ...api, id: 'a2' }] })
    expect(list.map((image) => image.id)).toEqual(['a1', 'a2'])
  })
})

describe('libraryIsFull', () => {
  it('is full at 50 and not before', () => {
    expect(MAX_PORTAL_IMAGES).toBe(50)
    expect(libraryIsFull(49)).toBe(false)
    expect(libraryIsFull(50)).toBe(true)
    expect(libraryIsFull(51)).toBe(true)
  })
})

describe('imageInUse', () => {
  it('matches the block source to the image url', () => {
    expect(imageInUse({ url: api.url }, api.url)).toBe(true)
    expect(imageInUse({ url: api.url }, 'https://other.example/x.png')).toBe(false)
    expect(imageInUse({ url: api.url }, undefined)).toBe(false)
    expect(imageInUse({ url: '' }, '')).toBe(false)
  })
})
