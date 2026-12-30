import {
  validateFamilyData,
  type FamilyValidationResult,
} from '../schema/family.ts'

export function parseFamilyJson(jsonText: string): FamilyValidationResult {
  let input: unknown

  try {
    input = JSON.parse(jsonText)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error

    return {
      success: false,
      errors: [{ path: 'json', message: `Invalid JSON: ${error.message}` }],
      warnings: [],
    }
  }

  return validateFamilyData(input)
}
