import { afterEach, describe, expect, it, vi } from 'vitest'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import { createAvatarAssets, revokeAvatarUrls } from './createAvatarAssets.ts'

function fileWithPath(name: string, webkitRelativePath: string): File {
  const file = new File(['image'], name, { type: 'image/png' })
  Object.defineProperty(file, 'webkitRelativePath', { value: webkitRelativePath })
  return file
}

describe('create avatar assets relative to the family JSON', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps exact relative paths and keeps the first duplicate', () => {
    const createObjectUrl = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second')

    const familyFile = fileWithPath('family.json', 'family/data/family.json')
    const assets = createAvatarAssets(
      [
        familyFile,
        fileWithPath('p1.webp', 'family/data/photos/p1.webp'),
        fileWithPath('p1-copy.webp', 'family/data/photos/p1.webp'),
        fileWithPath('p3.webp', 'family/data/photos/p3.webp'),
        fileWithPath('unused.webp', 'family/data/photos/unused.webp'),
        fileWithPath('outside.webp', 'family/photos/p1.webp'),
      ],
      familyFile,
      sampleFamilyData,
    )

    expect(assets.avatarUrls.get('photos/p1.webp')).toBe('blob:first')
    expect(assets.avatarUrls.get('photos/p3.webp')).toBe('blob:second')
    expect(createObjectUrl).toHaveBeenCalledTimes(2)
  })

  it('ignores files without a folder-relative path', () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL')

    const familyFile = fileWithPath('family.json', '')
    const assets = createAvatarAssets(
      [familyFile, fileWithPath('p1.webp', 'p1.webp')],
      familyFile,
      sampleFamilyData,
    )

    expect(assets.avatarUrls.size).toBe(0)
    expect(createObjectUrl).not.toHaveBeenCalled()
  })

  it('revokes previously created URLs if creating another URL fails', () => {
    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockImplementationOnce(() => {
        throw new Error('Object URLs are unavailable.')
      })
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL')
    const familyFile = fileWithPath('family.json', 'family/data/family.json')

    expect(() =>
      createAvatarAssets(
        [
          familyFile,
          fileWithPath('p1.webp', 'family/data/photos/p1.webp'),
          fileWithPath('p3.webp', 'family/data/photos/p3.webp'),
        ],
        familyFile,
        sampleFamilyData,
      ),
    ).toThrow('Object URLs are unavailable.')

    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:first')
  })

  it('revokes all object URLs when an imported result is discarded', () => {
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL')
    const avatarUrls = new Map([
      ['photos/p1.webp', 'blob:first'],
      ['photos/p3.webp', 'blob:second'],
    ])

    revokeAvatarUrls(avatarUrls.values())

    expect(revokeObjectUrl).toHaveBeenCalledTimes(2)
    expect(revokeObjectUrl).toHaveBeenNthCalledWith(1, 'blob:first')
    expect(revokeObjectUrl).toHaveBeenNthCalledWith(2, 'blob:second')
  })
})
