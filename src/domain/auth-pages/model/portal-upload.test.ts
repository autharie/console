import { describe, expect, it, vi } from 'vitest'

import type { PortalImage } from '../adapters/portal-image'
import { uploadPortalImage } from './portal-upload'

const stored: PortalImage = {
  id: 'i1',
  url: 'https://cp.example/portal-images/k1',
  contentType: 'image/png',
  sizeBytes: 10,
  createdAt: '2026-12-14T10:00:00Z',
}

const setup = (count = 3) => {
  const send = vi.fn().mockResolvedValue(stored)
  const setSource = vi.fn()
  return { send, setSource, deps: { count, send, setSource } }
}

const MB = 1024 * 1024

const fileOf = (size: number, type: string, name = 'logo') =>
  new File([new Uint8Array(size)], name, { type })

describe('uploadPortalImage', () => {
  it('gives a reason and sends nothing for a 3 MB file', async () => {
    const { send, setSource, deps } = setup()
    const problem = await uploadPortalImage(fileOf(3 * MB, 'image/png'), deps)
    expect(problem).toBe('Use an image of 2 MB or less.')
    expect(send).not.toHaveBeenCalled()
    expect(setSource).not.toHaveBeenCalled()
  })

  it('uploads an SVG file', async () => {
    const { send, setSource, deps } = setup()
    const problem = await uploadPortalImage(fileOf(10, 'image/svg+xml', 'logo.svg'), deps)
    expect(problem).toBeNull()
    expect(send).toHaveBeenCalledTimes(1)
    expect(setSource).toHaveBeenCalledWith(stored.url)
  })

  it('uploads an SVG file whose type is empty', async () => {
    const { send, deps } = setup()
    expect(await uploadPortalImage(fileOf(10, '', 'LOGO.SVG'), deps)).toBeNull()
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('gives a reason that names SVG for a file of another type', async () => {
    const { send, deps } = setup()
    const problem = await uploadPortalImage(fileOf(10, 'image/gif', 'logo.gif'), deps)
    expect(problem).toBe('Use a PNG, JPEG, WebP or SVG image.')
    expect(send).not.toHaveBeenCalled()
  })

  it('refuses an SVG file over 2 MB', async () => {
    const { send, deps } = setup()
    const problem = await uploadPortalImage(fileOf(3 * MB, 'image/svg+xml', 'logo.svg'), deps)
    expect(problem).toBe('Use an image of 2 MB or less.')
    expect(send).not.toHaveBeenCalled()
  })

  it('sets the block source to the new url after an upload', async () => {
    const { send, setSource, deps } = setup()
    const problem = await uploadPortalImage(fileOf(10, 'image/png'), deps)
    expect(problem).toBeNull()
    expect(send).toHaveBeenCalledTimes(1)
    expect(setSource).toHaveBeenCalledWith(stored.url)
  })

  it('sends nothing when the library is full', async () => {
    const { send, deps } = setup(50)
    const problem = await uploadPortalImage(fileOf(10, 'image/png'), deps)
    expect(problem).toContain('50 images')
    expect(send).not.toHaveBeenCalled()
  })

  it('leaves the source alone when the upload fails', async () => {
    const { send, setSource, deps } = setup()
    send.mockRejectedValue(new Error('refused'))
    await expect(uploadPortalImage(fileOf(10, 'image/png'), deps)).rejects.toThrow('refused')
    expect(setSource).not.toHaveBeenCalled()
  })
})
