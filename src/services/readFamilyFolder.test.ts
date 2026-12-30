import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFamilyFolder } from './readFamilyFolder.ts'

describe('read family folder', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requires a family JSON file', async () => {
    const result = await readFamilyFolder([])

    expect(result.success).toBe(false)
    if (result.success) throw new Error('An empty folder must not load.')
    expect(result.errors[0]?.message).toContain('one family JSON file')
  })

  it('rejects folders with multiple JSON files', async () => {
    const result = await readFamilyFolder([
      new File(['{}'], 'family.json'),
      new File(['{}'], 'backup.JSON'),
    ])

    expect(result.success).toBe(false)
    if (result.success) throw new Error('A folder with multiple JSON files must not load.')
    expect(result.errors[0]?.message).toContain('multiple JSON files')
  })

  it('returns a structured failure when the browser cannot create a file reader', async () => {
    vi.stubGlobal(
      'FileReader',
      class {
        constructor() {
          throw new Error('File reading is unavailable.')
        }
      },
    )

    const result = await readFamilyFolder([new File(['{}'], 'family.json')])

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'family.json',
        message: 'File reading is unavailable.',
      })
    }
  })
})
