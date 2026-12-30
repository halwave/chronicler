import { afterEach, describe, expect, it, vi } from 'vitest'
import sampleFamily from '../../sample-data/sample-family.json'
import { validateFamilyInput } from '../data/loader.ts'
import { createAvatarAssets, revokeAvatarUrls } from './createAvatarAssets.ts'

const validation = validateFamilyInput(sampleFamily)
if (!validation.success) throw new Error('Sample family data must be valid.')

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
      validation.data,
    )

    expect(assets.avatarUrls.get('photos/p1.webp')).toBe('blob:first')
    expect(assets.avatarUrls.get('photos/p3.webp')).toBe('blob:second')
    expect(assets.objectUrls).toEqual(['blob:first', 'blob:second'])
    expect(createObjectUrl).toHaveBeenCalledTimes(2)
  })

  it('ignores files without a folder-relative path', () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL')

    const familyFile = fileWithPath('family.json', '')
    const assets = createAvatarAssets(
      [familyFile, fileWithPath('p1.webp', 'p1.webp')],
      familyFile,
      validation.data,
    )

    expect(assets.avatarUrls.size).toBe(0)
    expect(assets.objectUrls).toEqual([])
    expect(createObjectUrl).not.toHaveBeenCalled()
  })

  it('revokes all object URLs when an imported result is discarded', () => {
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL')

    revokeAvatarUrls(['blob:first', 'blob:second'])

    expect(revokeObjectUrl).toHaveBeenCalledTimes(2)
    expect(revokeObjectUrl).toHaveBeenNthCalledWith(1, 'blob:first')
    expect(revokeObjectUrl).toHaveBeenNthCalledWith(2, 'blob:second')
  })
})
