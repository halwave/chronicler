import { describe, expect, it } from 'vitest'
import { getErrorMessage } from './errorService.ts'

describe('error service', () => {
  it('uses an error message when available', () => {
    expect(getErrorMessage(new Error('File read failed.'), 'Unknown error.')).toBe(
      'File read failed.',
    )
  })

  it('uses the operation fallback for unrecognized error values', () => {
    expect(getErrorMessage({ reason: 'File read failed.' }, 'Could not read file.')).toBe(
      'Could not read file.',
    )
  })
})
