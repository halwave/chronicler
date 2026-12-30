import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAvatarAssets } from './createAvatarAssets.ts'

function fileWithPath(name: string, webkitRelativePath: string): File {
  const file = new File(['image'], name, { type: 'image/png' })
  Object.defineProperty(file, 'webkitRelativePath', { value: webkitRelativePath })
  return file
}

describe('create avatar assets', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps exact relative paths and keeps the first duplicate', () => {
    const createObjectUrl = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second')

    const assets = createAvatarAssets([
      fileWithPath('p1.webp', 'family/photos/p1.webp'),
      fileWithPath('p1-copy.webp', 'family/photos/p1.webp'),
      fileWithPath('p2.webp', 'family/photos/p2.webp'),
    ])

    expect(assets.avatarUrls.get('photos/p1.webp')).toBe('blob:first')
    expect(assets.avatarUrls.get('photos/p2.webp')).toBe('blob:second')
    expect(assets.objectUrls).toEqual(['blob:first', 'blob:second'])
    expect(createObjectUrl).toHaveBeenCalledTimes(2)
  })

  it('ignores files without a folder-relative path', () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL')

    const assets = createAvatarAssets([
      fileWithPath('p1.webp', ''),
      fileWithPath('p2.webp', 'p2.webp'),
    ])

    expect(assets.avatarUrls.size).toBe(0)
    expect(assets.objectUrls).toEqual([])
    expect(createObjectUrl).not.toHaveBeenCalled()
  })
})
