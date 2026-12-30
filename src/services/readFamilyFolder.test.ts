import { describe, expect, it } from 'vitest'
import { readFamilyFolder } from './readFamilyFolder.ts'

describe('read family folder', () => {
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
})
