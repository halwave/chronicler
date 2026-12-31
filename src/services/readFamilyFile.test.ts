import { afterEach, describe, expect, it, vi } from 'vitest'
import sampleFamily from '../../sample-data/sample-family.json'
import { readFamilyFile } from './readFamilyFile.ts'

describe('read family JSON file', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('parses a valid family JSON file', async () => {
    const result = await readFamilyFile(
      new File([JSON.stringify(sampleFamily)], 'family.json'),
    )

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.meta.title).toBe(sampleFamily.meta.title)
    }
  })

  it('returns a validation error for invalid JSON content', async () => {
    const result = await readFamilyFile(new File(['{'], 'family.json'))

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors[0]?.path).toBe('json')
      expect(result.errors[0]?.message).toContain('Invalid JSON')
    }
  })

  it('returns a structured failure when the browser cannot read the file', async () => {
    vi.spyOn(File.prototype, 'text').mockRejectedValue(
      new Error('File reading is unavailable.'),
    )

    const result = await readFamilyFile(new File(['{}'], 'family.json'))

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'family.json',
        message: 'File reading is unavailable.',
      })
    }
  })
})
