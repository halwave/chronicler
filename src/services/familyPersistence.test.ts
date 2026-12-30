import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import {
  clearLastFamily,
  loadLastFamily,
  saveLastFamily,
} from './familyPersistence.ts'

describe('family persistence', () => {
  afterEach(async () => {
    await clearLastFamily()
  })

  it('removes the saved family and its avatar blobs', async () => {
    const avatarBlobs = new Map([
      ['photos/person.webp', new Blob(['image'], { type: 'image/webp' })],
    ])

    await saveLastFamily(sampleFamilyData, avatarBlobs)
    expect(await loadLastFamily()).toEqual({
      data: sampleFamilyData,
      avatarBlobs: [...avatarBlobs],
    })

    await clearLastFamily()

    expect(await loadLastFamily()).toBeUndefined()
  })

  it('allows clearing storage when no family has been saved', async () => {
    await expect(clearLastFamily()).resolves.toBeUndefined()
    await expect(loadLastFamily()).resolves.toBeUndefined()
  })
})
