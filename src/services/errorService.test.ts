import { describe, expect, it } from 'vitest'
import { getErrorMessage, toValidationIssue } from './errorService.ts'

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

  it('builds a validation issue with the operation path', () => {
    expect(toValidationIssue(undefined, 'familyFolder', 'Could not read folder.')).toEqual({
      path: 'familyFolder',
      message: 'Could not read folder.',
    })
  })
})
