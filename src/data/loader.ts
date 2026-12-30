import { validateFamilySchema } from '../family/schemaValidator.ts'
import { validateFamilyData } from '../family/validator.ts'
import type { FamilyValidationResult } from '../family/validationTypes.ts'
import { getErrorMessage } from '../services/errorService.ts'

export type { FamilyValidationResult } from '../family/validationTypes.ts'

export function validateFamilyInput(input: unknown): FamilyValidationResult {
  const schemaResult = validateFamilySchema(input)
  if (!schemaResult.success) return schemaResult

  const errors = validateFamilyData(schemaResult.data)
  if (errors.length > 0) {
    return { success: false, errors, warnings: schemaResult.warnings }
  }
  return {
    success: true,
    data: schemaResult.data,
    warnings: schemaResult.warnings,
  }
}

export function parseFamilyJson(jsonText: string): FamilyValidationResult {
  let input: unknown

  try {
    input = JSON.parse(jsonText)
  } catch (error) {
    return {
      success: false,
      errors: [
        {
          path: 'json',
          message: `Invalid JSON: ${getErrorMessage(error, 'The JSON could not be parsed.')}`,
        },
      ],
      warnings: [],
    }
  }

  return validateFamilyInput(input)
}
